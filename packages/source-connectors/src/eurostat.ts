import { z } from "zod";
import { formatError, httpGet, parseJson, SourceError, type HttpOptions } from "./http";

/**
 * Conector de Eurostat (Statistics API, JSON-stat 2.0).
 * Documentación: https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/api-statistics
 * Plantilla: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{datasetCode}?{filtros}
 * La estructura JSON-stat (id, size, dimension, value, status) se ha tomado de respuestas reales.
 */
const BASE = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data";

const Category = z.object({ index: z.record(z.string(), z.number()), label: z.record(z.string(), z.string()).optional() }).loose();
const JsonStat = z
  .object({
    label: z.string(),
    source: z.string().optional(),
    updated: z.string().optional(),
    id: z.array(z.string()),
    size: z.array(z.number()),
    dimension: z.record(z.string(), z.object({ label: z.string().optional(), category: Category }).loose()),
    value: z.union([z.record(z.string(), z.number().nullable()), z.array(z.number().nullable())]),
    status: z.union([z.record(z.string(), z.string()), z.array(z.string().nullable())]).optional(),
  })
  .loose();
const ErrorBody = z.object({ error: z.union([z.array(z.object({ label: z.string() }).loose()), z.object({ label: z.string() }).loose()]) }).loose();
const Warning = z.object({ warning: z.object({ status: z.union([z.number(), z.string()]), label: z.string() }).loose() }).loose();

export interface EurostatObservation {
  /** Código de categoría por dimensión, p. ej. { geo: "ES", time: "2025-12" }. */
  key: Record<string, string>;
  value: number | null;
  /** Indicador de estado de Eurostat (p. ej. "p" provisional, "e" estimado), si lo hay. */
  status: string | null;
}

export interface EurostatDataset {
  code: string;
  label: string;
  updated: string | null;
  url: string;
  dimensions: { id: string; label: string; categories: { code: string; label: string }[] }[];
  observations: EurostatObservation[];
}

export type EurostatTime = { last: number } | { since?: string; until?: string };

const DATASET_CODE = /^[a-z0-9_]{3,40}$/i;
const FILTER_VALUE = /^[A-Za-z0-9_\-.]{1,40}$/;

/** Decodifica el cubo JSON-stat en una lista de observaciones (orden fila-mayor, como define JSON-stat). */
export function decodeJsonStat(js: z.infer<typeof JsonStat>): { dimensions: EurostatDataset["dimensions"]; observations: EurostatObservation[] } {
  const dims = js.id.map((id) => {
    const d = js.dimension[id];
    if (!d) throw new Error(`Dimensión ausente: ${id}`);
    const codes = Object.entries(d.category.index).sort((a, b) => a[1] - b[1]).map(([code]) => code);
    return { id, label: d.label ?? id, categories: codes.map((code) => ({ code, label: d.category.label?.[code] ?? code })) };
  });
  const strides = js.size.map((_, i) => js.size.slice(i + 1).reduce((a, b) => a * b, 1));
  const valueAt = (i: number): number | null | undefined => (Array.isArray(js.value) ? js.value[i] : js.value[String(i)]);
  const statusAt = (i: number): string | null => {
    if (!js.status) return null;
    return (Array.isArray(js.status) ? js.status[i] : js.status[String(i)]) ?? null;
  };
  const total = js.size.reduce((a, b) => a * b, 1);
  const observations: EurostatObservation[] = [];
  for (let i = 0; i < total; i++) {
    const v = valueAt(i);
    const s = statusAt(i);
    if (v === undefined && s === null) continue; // celda sin dato ni estado
    const key: Record<string, string> = {};
    dims.forEach((d, k) => {
      key[d.id] = d.categories[Math.floor(i / strides[k]!) % js.size[k]!]!.code;
    });
    observations.push({ key, value: v ?? null, status: s });
  }
  return { dimensions: dims, observations };
}

export class EurostatClient {
  constructor(private readonly http: HttpOptions = {}) {}

  async getDataset(
    code: string,
    filters: Record<string, string | string[]> = {},
    time?: EurostatTime,
    lang: "EN" | "FR" | "DE" = "EN",
  ): Promise<EurostatDataset> {
    if (!DATASET_CODE.test(code)) throw new SourceError("eurostat", "invalid_input", "Código de conjunto de datos de Eurostat no válido.");
    const params = new URLSearchParams({ format: "JSON", lang });
    for (const [dim, values] of Object.entries(filters)) {
      for (const v of Array.isArray(values) ? values : [values]) {
        if (!FILTER_VALUE.test(dim) || !FILTER_VALUE.test(v)) throw new SourceError("eurostat", "invalid_input", "Filtro de Eurostat no válido.");
        params.append(dim, v);
      }
    }
    if (time && "last" in time) params.set("lastTimePeriod", String(Math.max(1, Math.trunc(time.last))));
    else if (time) {
      if (time.since) params.set("sinceTimePeriod", time.since);
      if (time.until) params.set("untilTimePeriod", time.until);
    }
    const url = `${BASE}/${code}?${params}`;
    const raw = await httpGet("eurostat", url, "application/json", this.http);
    const json = parseJson("eurostat", raw);

    const warning = Warning.safeParse(json);
    if (warning.success && String(warning.data.warning.status) === "413")
      throw new SourceError("eurostat", "pending", "Eurostat está preparando estos datos. Vuelve a intentarlo en unos minutos.", 413);
    if (raw.status !== 200) {
      const err = ErrorBody.safeParse(json);
      const label = err.success ? (Array.isArray(err.data.error) ? err.data.error[0]?.label : err.data.error.label) : undefined;
      throw new SourceError(
        "eurostat",
        raw.status === 404 ? "not_found" : "invalid_input",
        raw.status === 404 ? "Eurostat no tiene datos para esa consulta." : `Eurostat ha rechazado la consulta${label ? `: ${label}` : ""}.`,
        raw.status,
      );
    }
    const parsed = JsonStat.safeParse(json);
    if (!parsed.success) throw formatError("eurostat", "JSON-stat");
    let decoded;
    try {
      decoded = decodeJsonStat(parsed.data);
    } catch {
      throw formatError("eurostat", "dimensiones");
    }
    return { code, label: parsed.data.label, updated: parsed.data.updated ?? null, url, ...decoded };
  }
}

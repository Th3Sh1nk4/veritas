import { z } from "zod";
import { formatError, httpGet, parseJson, SourceError, type HttpOptions } from "./http";

/**
 * Conector del catálogo datos.gob.es (API linked-data).
 * Documentación: https://datos.gob.es/es/accessible-apidata
 * Estructura de respuesta (result.items…) tomada de respuestas reales (2026-12-01).
 */
const BASE = "https://datos.gob.es/apidata/catalog";

const LangValue = z.union([z.string(), z.object({ _value: z.string(), _lang: z.string().optional() }).loose()]);
const LangValues = z.union([LangValue, z.array(LangValue)]).transform((v) => (Array.isArray(v) ? v : [v]));
const Distribution = z
  // byteSize llega a veces como número y a veces como texto, según el organismo que publica.
  .object({
    // accessURL llega como texto o como lista de enlaces.
    accessURL: z.union([z.string(), z.array(z.string())]).optional(),
    // format llega como URI (…/file-type/CSV) o como objeto { value: "application/xml" }.
    format: z.union([z.string(), z.object({ value: z.string() }).loose()]).optional(),
    title: LangValues.optional(), byteSize: z.union([z.number(), z.string()]).optional() })
  .loose();
const Dataset = z
  .object({
    _about: z.string(),
    identifier: z.string().optional(),
    title: LangValues,
    description: LangValues.optional(),
    publisher: z.string().optional(),
    license: z.string().optional(),
    keyword: LangValues.optional(),
    theme: z.union([z.string(), z.array(z.string())]).optional(),
    modified: z.string().optional(),
    issued: z.string().optional(),
    distribution: z.union([Distribution, z.array(Distribution)]).optional(),
  })
  .loose();
// Cada conjunto de datos se valida por separado: uno con formato inesperado no invalida la página.
const ListResponse = z.object({
  result: z.object({ items: z.array(z.unknown()), page: z.number().optional(), next: z.string().optional() }).loose(),
});

export interface CatalogDataset {
  uri: string;
  id: string | null;
  title: string;
  description: string | null;
  publisherUri: string | null;
  licence: string | null;
  keywords: string[];
  themes: string[];
  modified: string | null;
  distributions: { url: string; format: string | null; title: string | null }[];
}

export interface CatalogPage {
  items: CatalogDataset[];
  page: number;
  hasNext: boolean;
  /** Conjuntos de datos omitidos por tener un formato que no se ha podido interpretar. */
  skipped: number;
}

/** Elige el texto en español si existe; si no, el primero. */
function pick(values: z.infer<typeof LangValues> | undefined): string | null {
  if (!values?.length) return null;
  const es = values.find((v) => typeof v !== "string" && v._lang === "es");
  const first = es ?? values[0]!;
  return (typeof first === "string" ? first : first._value).trim() || null;
}

function fileType(format: string | { value: string } | undefined): string | null {
  if (!format) return null;
  const v = typeof format === "string" ? format : format.value;
  return v.includes("/file-type/") ? (v.split("/").pop() ?? v) : v;
}

function toDataset(d: z.infer<typeof Dataset>): CatalogDataset {
  const dist = d.distribution ? (Array.isArray(d.distribution) ? d.distribution : [d.distribution]) : [];
  return {
    uri: d._about,
    id: d.identifier ?? null,
    title: pick(d.title) ?? "(sin título)",
    description: pick(d.description),
    publisherUri: d.publisher ?? null,
    licence: d.license ?? null,
    keywords: (d.keyword ?? []).map((k) => (typeof k === "string" ? k : k._value)),
    themes: d.theme ? (Array.isArray(d.theme) ? d.theme : [d.theme]).map((t) => t.split("/").pop() ?? t) : [],
    modified: d.modified ?? null,
    distributions: dist.flatMap((x) => {
      const url = Array.isArray(x.accessURL) ? x.accessURL[0] : x.accessURL;
      return url ? [{ url, format: fileType(x.format), title: pick(x.title) }] : [];
    }),
  };
}

export class DatosGobClient {
  constructor(private readonly http: HttpOptions = {}) {}

  /** Busca conjuntos de datos por título (admite coincidencia parcial). */
  async searchByTitle(term: string, opts: { page?: number; pageSize?: number } = {}): Promise<CatalogPage> {
    const clean = term.replace(/[/\\?#%]/g, " ").trim();
    if (clean.length < 2) throw new SourceError("datos-gob-es", "invalid_input", "Escribe al menos dos letras para buscar.");
    const page = Math.max(0, Math.trunc(opts.page ?? 0));
    const pageSize = Math.min(Math.max(Math.trunc(opts.pageSize ?? 10), 1), 50);
    const url = `${BASE}/dataset/title/${encodeURIComponent(clean)}?_pageSize=${pageSize}&_page=${page}`;
    const raw = await httpGet("datos-gob-es", url, "application/json", this.http);
    if (raw.status !== 200) throw new SourceError("datos-gob-es", "http", `datos.gob.es ha respondido con el código ${raw.status}.`, raw.status);
    const parsed = ListResponse.safeParse(parseJson("datos-gob-es", raw));
    if (!parsed.success) throw formatError("datos-gob-es", "catálogo");
    const items: CatalogDataset[] = [];
    let skipped = 0;
    for (const raw of parsed.data.result.items) {
      const d = Dataset.safeParse(raw);
      if (d.success) items.push(toDataset(d.data));
      else skipped++;
    }
    return { items, page, hasNext: !!parsed.data.result.next, skipped };
  }
}

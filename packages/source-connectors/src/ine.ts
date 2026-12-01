import { z } from "zod";
import { formatError, httpGet, parseJson, SourceError, type HttpOptions } from "./http";

/**
 * Conector del INE (API JSON Tempus3).
 * Documentación: https://www.ine.es/dyngs/DAB/index.htm?cid=1100
 * Estructura de URL: https://servicios.ine.es/wstempus/js/{idioma}/{función}/{input}[?parámetros]
 * Los nombres de campo (COD, Nombre, Data, Fecha, Valor…) se han tomado de respuestas reales
 * (2026-12-01): la documentación solo los describe en prosa.
 */
const BASE = "https://servicios.ine.es/wstempus/js/ES";

const DataPoint = z
  .object({
    // Los datos anteriores a 1970 llegan SIN «Fecha» (observado en IPC290750, 1962-1969).
    Fecha: z.number().optional(),
    FK_TipoDato: z.number().optional(),
    FK_Periodo: z.number().optional(),
    Anyo: z.number(),
    Valor: z.number().nullable(),
    Secreto: z.boolean().optional(),
  })
  .loose();
const SeriesData = z.object({ COD: z.string(), Nombre: z.string(), FK_Unidad: z.number().optional(), FK_Escala: z.number().optional(), Data: z.array(DataPoint) }).loose();
const SeriesMeta = z
  .object({
    COD: z.string(),
    Nombre: z.string(),
    T3_Operacion: z.string().optional(),
    Decimales: z.number().optional(),
    T3_Periodicidad: z.string().optional(),
    T3_Publicacion: z.string().optional(),
    T3_Clasificacion: z.string().optional(),
    T3_Escala: z.string().optional(),
    T3_Unidad: z.string().optional(),
  })
  .loose();

export interface IneDataPoint {
  /** Fecha de referencia del periodo (zona horaria de Madrid), AAAA-MM-DD. */
  date: string;
  year: number;
  periodId: number | null;
  /** null cuando el INE no publica el dato. */
  value: number | null;
  /** Dato protegido por secreto estadístico. */
  secret: boolean;
  /** 1 = definitivo; otros identificadores indican dato provisional o avance (según Tempus3). */
  dataTypeId: number | null;
}

export interface IneSeriesData {
  code: string;
  name: string;
  points: IneDataPoint[];
  url: string;
}

export interface IneSeriesMeta {
  code: string;
  name: string;
  operation: string | null;
  periodicity: string | null;
  unit: string | null;
  scale: string | null;
  classification: string | null;
  decimals: number | null;
}

const madridDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });

/**
 * Fecha a partir del año y del periodo de Tempus3 cuando falta «Fecha».
 * Periodos observados: 1-12 = meses; 19-22 = trimestres 1-4. Otros: null (el punto se descarta).
 */
export function inePeriodToDate(year: number, periodId: number | undefined): string | null {
  if (periodId !== undefined && periodId >= 1 && periodId <= 12) return `${year}-${String(periodId).padStart(2, "0")}-01`;
  if (periodId !== undefined && periodId >= 19 && periodId <= 22) return `${year}-${String((periodId - 19) * 3 + 1).padStart(2, "0")}-01`;
  return null;
}

/** El INE devuelve las fechas como milisegundos desde 1970 de la medianoche de Madrid. */
export function ineTimestampToDate(ms: number): string {
  return madridDate.format(new Date(ms));
}

const SERIES_CODE = /^[A-Z0-9_]{3,40}$/i;

export class IneClient {
  constructor(private readonly http: HttpOptions = {}) {}

  private async getJson(path: string) {
    const url = `${BASE}${path}`;
    const raw = await httpGet("ine", url, "application/json", this.http).catch((e: unknown) => {
      // El INE responde 500 con una página HTML cuando el código de serie no existe.
      if (e instanceof SourceError && e.status === 500)
        throw new SourceError("ine", "not_found", "El INE no ha encontrado esa serie o no está disponible ahora.", 500);
      throw e;
    });
    if (raw.status !== 200 || !raw.contentType.includes("json"))
      throw new SourceError("ine", "http", `El INE ha respondido con el código ${raw.status}.`, raw.status);
    return { url, json: parseJson("ine", raw) };
  }

  private checkCode(code: string) {
    if (!SERIES_CODE.test(code)) throw new SourceError("ine", "invalid_input", "Código de serie del INE no válido (ejemplo: IPC251856).");
  }

  /**
   * Datos de una serie. `last` = últimos n periodos; o un intervalo de fechas.
   * Sin opciones, el INE devuelve solo el último dato.
   */
  async getSeriesData(code: string, opts: { last?: number; from?: string; to?: string } = {}): Promise<IneSeriesData> {
    this.checkCode(code);
    const params = new URLSearchParams();
    if (opts.last) params.set("nult", String(Math.min(Math.max(Math.trunc(opts.last), 1), 1000)));
    else if (opts.from || opts.to) params.set("date", `${(opts.from ?? "").replaceAll("-", "")}:${(opts.to ?? "").replaceAll("-", "")}`);
    const { url, json } = await this.getJson(`/DATOS_SERIE/${code}${params.size ? `?${params}` : ""}`);
    const parsed = SeriesData.safeParse(json);
    if (!parsed.success) throw formatError("ine", "DATOS_SERIE");
    return {
      code: parsed.data.COD,
      name: parsed.data.Nombre.trim(),
      url,
      points: parsed.data.Data.flatMap((d) => {
        const date = d.Fecha !== undefined ? ineTimestampToDate(d.Fecha) : inePeriodToDate(d.Anyo, d.FK_Periodo);
        return date ? [{ ...d, date }] : [];
      }).map((d) => ({
        date: d.date,
        year: d.Anyo,
        periodId: d.FK_Periodo ?? null,
        value: d.Secreto ? null : d.Valor,
        secret: d.Secreto ?? false,
        dataTypeId: d.FK_TipoDato ?? null,
      })),
    };
  }

  /** Metadatos legibles de una serie (operación, periodicidad, unidad…). */
  async getSeries(code: string): Promise<IneSeriesMeta> {
    this.checkCode(code);
    const { json } = await this.getJson(`/SERIE/${code}?tip=A`);
    const parsed = SeriesMeta.safeParse(json);
    if (!parsed.success) throw formatError("ine", "SERIE");
    const d = parsed.data;
    const clean = (s: string | undefined) => (s && s.trim() ? s.trim() : null);
    return {
      code: d.COD,
      name: d.Nombre.trim(),
      operation: clean(d.T3_Operacion),
      periodicity: clean(d.T3_Periodicidad),
      unit: clean(d.T3_Unidad),
      scale: clean(d.T3_Escala),
      classification: clean(d.T3_Clasificacion),
      decimals: d.Decimales ?? null,
    };
  }
}

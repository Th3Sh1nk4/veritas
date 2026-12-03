/**
 * Cliente HTTP común para las fuentes oficiales.
 * - Tiempo máximo por petición y reintentos solo ante fallos transitorios (red, 5xx, 429).
 * - Errores tipados con un mensaje comprensible: nunca se oculta que una fuente ha fallado.
 * - Las respuestas se validan con Zod en cada conector: si una fuente cambia su formato, se detecta.
 */

export type SourceId = "boe" | "ine" | "eurostat" | "datos-gob-es";

export type SourceErrorKind = "network" | "timeout" | "not_found" | "http" | "format" | "pending" | "invalid_input";

export class SourceError extends Error {
  constructor(
    readonly source: SourceId,
    readonly kind: SourceErrorKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "SourceError";
  }
}

export interface HttpOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  /** Espera base entre reintentos (ms). Se duplica en cada intento. */
  backoffMs?: number;
  /**
   * Prefijo de un intermediario propio (p. ej. "/api/fuentes/ine"). Si se indica, la petición a
   * https://servicios.ine.es/ruta?x se envía a /api/fuentes/ine/ruta?x. Lo usa la web porque algunos
   * organismos no permiten consultas directas desde el navegador (CORS).
   */
  proxyPrefix?: string;
}

/** Reescribe una URL oficial para pasar por el intermediario, conservando ruta y parámetros. */
export function viaProxy(url: string, prefix: string | undefined): string {
  if (!prefix) return url;
  const u = new URL(url);
  return `${prefix.replace(/\/$/, "")}${u.pathname}${u.search}`;
}

export const USER_AGENT = "VERITAS-verificador/0.1 (plataforma independiente de verificacion)";

const SOURCE_NAMES: Record<SourceId, string> = {
  boe: "el BOE",
  ine: "el INE",
  eurostat: "Eurostat",
  "datos-gob-es": "datos.gob.es",
};

export interface RawResponse {
  status: number;
  contentType: string;
  body: string;
}

export async function httpGet(source: SourceId, url: string, accept: string, opts: HttpOptions = {}): Promise<RawResponse> {
  const doFetch = opts.fetchImpl ?? fetch;
  const retries = opts.retries ?? 2;
  const backoff = opts.backoffMs ?? 500;
  const name = SOURCE_NAMES[source];
  let lastError: SourceError | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, backoff * 2 ** (attempt - 1)));
    let res: Response;
    try {
      res = await doFetch(viaProxy(url, opts.proxyPrefix), {
        // En el navegador no se envía User-Agent: es una cabecera no estándar para CORS y forzaría
        // una petición previa (preflight) que el INE no admite. El navegador ya envía el suyo.
        headers: typeof window === "undefined" ? { accept, "user-agent": USER_AGENT } : { accept },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
      });
    } catch (e) {
      const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      lastError = new SourceError(
        source,
        timeout ? "timeout" : "network",
        timeout ? `${name} no ha respondido a tiempo.` : `No se ha podido conectar con ${name}.`,
      );
      continue;
    }
    const body = await res.text();
    const contentType = res.headers.get("content-type") ?? "";
    if (res.status >= 500 || res.status === 429) {
      lastError = new SourceError(source, "http", `${name} ha devuelto un error temporal (${res.status}).`, res.status);
      continue;
    }
    return { status: res.status, contentType, body };
  }
  throw lastError ?? new SourceError(source, "network", `No se ha podido conectar con ${name}.`);
}

export function parseJson(source: SourceId, raw: RawResponse): unknown {
  try {
    return JSON.parse(raw.body);
  } catch {
    throw new SourceError(source, "format", `La respuesta de ${SOURCE_NAMES[source]} no tiene el formato esperado.`, raw.status);
  }
}

export function formatError(source: SourceId, detail: string): SourceError {
  return new SourceError(source, "format", `La respuesta de ${SOURCE_NAMES[source]} ha cambiado de formato (${detail}).`);
}

/** "20241031" → "2024-10-31"; null si no es una fecha válida. */
export function compactDateToIso(value: string | null | undefined): string | null {
  if (!value || !/^\d{8}$/.test(value)) return null;
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
}

/** "20261201T124526Z" → "2026-12-01T12:45:26Z". */
export function compactDateTimeToIso(value: string | null | undefined): string | null {
  const m = value?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null;
}

/** Date | "2026-11-27" → "20261127". */
export function toCompactDate(value: Date | string): string {
  const iso = typeof value === "string" ? value : value.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`Fecha no válida: ${iso}`);
  return iso.replaceAll("-", "");
}

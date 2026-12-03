import type { SourceId } from "./http";

/**
 * Lista cerrada de lo que el intermediario de VERITAS puede consultar en cada fuente oficial.
 * Cualquier otra ruta se rechaza: el intermediario no puede usarse para visitar otros sitios.
 * Cada patrón corresponde a una función que usan los conectores (ver docs/SOURCES.md).
 */
export interface ProxyRule {
  origin: string;
  paths: RegExp[];
  /** Segundos que la respuesta puede guardarse en caché. */
  cacheSeconds: number;
}

export const PROXY_RULES: Record<SourceId, ProxyRule> = {
  ine: {
    origin: "https://servicios.ine.es",
    paths: [/^\/wstempus\/js\/ES\/(DATOS_SERIE|SERIE)\/[A-Za-z0-9_]{3,40}$/],
    cacheSeconds: 3600,
  },
  eurostat: {
    origin: "https://ec.europa.eu",
    paths: [/^\/eurostat\/api\/dissemination\/statistics\/1\.0\/data\/[a-z0-9_]{3,40}$/i],
    cacheSeconds: 3600,
  },
  boe: {
    origin: "https://www.boe.es",
    paths: [
      /^\/datosabiertos\/api\/boe\/sumario\/\d{8}$/,
      /^\/datosabiertos\/api\/legislacion-consolidada$/,
      /^\/datosabiertos\/api\/legislacion-consolidada\/id\/BOE-[A-Z]-\d{4}-\d{1,6}\/(metadatos|analisis|texto\/indice|texto\/bloque\/[A-Za-z0-9_-]{1,40})$/,
    ],
    cacheSeconds: 900,
  },
  "datos-gob-es": {
    origin: "https://datos.gob.es",
    paths: [/^\/apidata\/catalog\/dataset\/title\/[^/]{2,120}$/],
    cacheSeconds: 3600,
  },
};

export const PROXY_SOURCES = Object.keys(PROXY_RULES) as SourceId[];

/** Construye la URL oficial a partir de lo que pide el intermediario, o null si no está permitido. */
export function resolveProxyTarget(source: string, path: string, search: string): { url: string; rule: ProxyRule } | null {
  if (!(source in PROXY_RULES)) return null;
  const rule = PROXY_RULES[source as SourceId];
  // Sin «..», barras dobles ni caracteres de control: la ruta se compara tal cual.
  if (/(\.\.|\/\/|[\u0000-\u001f\\])/.test(path)) return null;
  if (!rule.paths.some((re) => re.test(path))) return null;
  if (search.length > 2000) return null;
  return { url: `${rule.origin}${path}${search}`, rule };
}

/** Prefijos del intermediario de la web para cada fuente. */
export function webProxyOptions(base = "/api/fuentes"): Record<SourceId, { proxyPrefix: string }> {
  return Object.fromEntries(PROXY_SOURCES.map((s) => [s, { proxyPrefix: `${base}/${s}` }])) as Record<SourceId, { proxyPrefix: string }>;
}

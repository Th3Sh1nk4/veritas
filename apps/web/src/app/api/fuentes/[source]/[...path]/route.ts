import { PROXY_RULES, resolveProxyTarget, USER_AGENT } from "@veritas/source-connectors";

/**
 * Intermediario hacia las fuentes oficiales (INE, BOE, Eurostat, datos.gob.es).
 *
 * Existe porque algunos organismos no permiten consultas directas desde el navegador (CORS) y
 * pueden cambiarlo sin aviso (el INE lo retiró entre el 1 y el 3 de diciembre de 2026).
 * Solo admite GET a la lista cerrada de rutas de PROXY_RULES: no sirve para visitar otros sitios.
 * Las respuestas se guardan en caché para no sobrecargar a los organismos.
 */
const MAX_BYTES = 15 * 1024 * 1024;

export async function GET(request: Request, { params }: { params: Promise<{ source: string; path: string[] }> }) {
  const { source, path } = await params;
  const search = new URL(request.url).search;
  const target = resolveProxyTarget(source, `/${path.join("/")}`, search);
  if (!target) return Response.json({ error: "Consulta no permitida." }, { status: 400 });

  const rule = PROXY_RULES[source as keyof typeof PROXY_RULES];
  const upstreamUrl = `${rule.origin}/${path.map(encodeURIComponent).join("/")}${search}`;
  const accept = /xml/.test(request.headers.get("accept") ?? "") ? "application/xml" : "application/json";

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: { accept, "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(20_000),
      next: { revalidate: rule.cacheSeconds },
    });
  } catch {
    return Response.json({ error: "La fuente oficial no responde." }, { status: 504 });
  }

  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return Response.json({ error: "Respuesta demasiado grande." }, { status: 502 });

  return new Response(body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "cache-control": upstream.ok ? `public, max-age=300, s-maxage=${rule.cacheSeconds}` : "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

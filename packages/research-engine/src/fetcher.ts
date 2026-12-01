import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Descarga segura de páginas para validar citas.
 *
 * Protección SSRF: antes de cada petición (y de cada redirección) se resuelve el DNS y se rechaza
 * cualquier IP privada, local o de metadatos de la nube. Límites de tamaño, tiempo y redirecciones.
 * El contenido descargado es DATO no confiable: solo se usa para buscar texto, nunca se ejecuta.
 *
 * Limitación conocida: entre la comprobación DNS y la conexión puede haber un cambio de DNS
 * (DNS rebinding). Para producción, el trabajador debe ejecutarse en una red sin acceso a servicios
 * internos (docs/SECURITY.md).
 */

export interface FetchedPage {
  url: string;
  status: number;
  contentType: string;
  title: string | null;
  text: string;
  sha256: string;
  byteSize: number;
}

export interface PageFetcher {
  fetch(url: string): Promise<FetchedPage>;
}

export class FetchError extends Error {}

const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || /^(fc|fd|fe8|fe9|fea|feb)/.test(v);
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p as [number, number, number, number];
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

async function assertPublicUrl(raw: string, resolve: typeof lookup): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchError("URL no válida");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new FetchError("Protocolo no permitido");
  if (url.username || url.password) throw new FetchError("URL con credenciales");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await resolve(host, { all: true }).catch(() => []);
  if (addresses.length === 0) throw new FetchError("No se pudo resolver el dominio");
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new FetchError("Destino privado o local bloqueado");
  return url;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Convierte HTML en texto plano (suficiente para buscar citas; no pretende ser un lector completo). */
export function htmlToText(html: string): { title: string | null; text: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const text = html
    .replace(/<(script|style|noscript|template|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|br|section|article)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return { title: title ? decodeEntities(title).trim() : null, text: decodeEntities(text) };
}

export class SafeFetcher implements PageFetcher {
  constructor(
    private readonly deps: { fetchImpl?: typeof fetch; resolve?: typeof lookup } = {},
  ) {}

  async fetch(raw: string): Promise<FetchedPage> {
    const doFetch = this.deps.fetchImpl ?? fetch;
    const resolve = this.deps.resolve ?? lookup;
    let current = await assertPublicUrl(raw, resolve);

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await doFetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": "VERITAS-verificador/0.1 (validacion de citas)", accept: "text/html,text/plain;q=0.9,*/*;q=0.5" },
      }).catch((e: unknown) => {
        throw new FetchError(e instanceof Error && e.name === "TimeoutError" ? "Tiempo de espera agotado" : "No se pudo conectar");
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) throw new FetchError("Redirección sin destino");
        current = await assertPublicUrl(new URL(location, current).toString(), resolve);
        continue;
      }
      if (!res.ok) throw new FetchError(`La fuente respondió con el código ${res.status}`);

      const declared = Number(res.headers.get("content-length") ?? "0");
      if (declared > MAX_BYTES) throw new FetchError("La página es demasiado grande");
      const reader = res.body?.getReader();
      if (!reader) throw new FetchError("Respuesta vacía");
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BYTES) {
          await reader.cancel();
          throw new FetchError("La página es demasiado grande");
        }
        chunks.push(value);
      }
      const bytes = Buffer.concat(chunks);
      const contentType = res.headers.get("content-type") ?? "";
      if (/application\/pdf/i.test(contentType)) throw new FetchError("Documento PDF: la validación automática de PDF llegará en la Fase 4");
      if (!/text\/|html|xml|json/i.test(contentType)) throw new FetchError(`Tipo de contenido no admitido (${contentType || "desconocido"})`);
      const body = bytes.toString("utf8");
      const { title, text } = /html|xml/i.test(contentType) ? htmlToText(body) : { title: null, text: body };
      return {
        url: current.toString(),
        status: res.status,
        contentType,
        title,
        text,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        byteSize: size,
      };
    }
    throw new FetchError("Demasiadas redirecciones");
  }
}

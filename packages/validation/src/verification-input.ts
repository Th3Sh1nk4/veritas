import { z } from "zod";

export const MAX_CLAIM_TEXT_LENGTH = 20_000;
export const MIN_CLAIM_TEXT_LENGTH = 3;

/** Solo se aceptan URL http(s) públicas. Se rechazan esquemas peligrosos y destinos locales. */
export const PublicUrlSchema = z
  .string()
  .trim()
  .max(2_048, "La dirección es demasiado larga.")
  .refine((value) => {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" && url.protocol !== "http:") return false;
      if (url.username || url.password) return false;
      return !isPrivateHost(url.hostname);
    } catch {
      return false;
    }
  }, "Escribe una dirección web completa que empiece por https://");

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host.includes(":")) {
    // IPv6: loopback, sin especificar, únicas locales (fc00::/7), enlace local y mapeadas IPv4.
    return host === "::1" || host === "::" || /^(fc|fd|fe8|fe9|fea|feb)/.test(host) || host.startsWith("::ffff:");
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

export const TextInputSchema = z.object({
  kind: z.literal("text"),
  text: z
    .string()
    .trim()
    .min(MIN_CLAIM_TEXT_LENGTH, "Escribe al menos unas palabras para poder investigarlas.")
    .max(MAX_CLAIM_TEXT_LENGTH, `El texto no puede superar ${MAX_CLAIM_TEXT_LENGTH.toLocaleString("es-ES")} caracteres.`),
});

export const UrlInputSchema = z.object({
  kind: z.literal("url"),
  url: PublicUrlSchema,
});

/**
 * Entrada del verificador. En fases posteriores se añadirán archivos (imagen, PDF, audio, vídeo),
 * que se validan en el servidor por tipo real y tamaño, nunca solo por extensión.
 */
export const VerificationInputSchema = z.discriminatedUnion("kind", [TextInputSchema, UrlInputSchema]);
export type VerificationInput = z.infer<typeof VerificationInputSchema>;

/** Interpreta lo que la persona escribe en el buscador: URL si lo parece, texto en caso contrario. */
export function detectVerificationInput(raw: string): VerificationInput {
  const value = raw.trim();
  if (/^https?:\/\/\S+$/i.test(value)) return { kind: "url", url: value };
  return { kind: "text", text: value };
}

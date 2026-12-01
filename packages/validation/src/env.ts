import { z } from "zod";

/**
 * Configuración pública de Supabase (URL del proyecto y clave anon/publishable).
 * Estas dos claves pueden viajar al navegador: la protección real son las políticas RLS.
 * La clave service_role / secret NUNCA debe llegar aquí: se rechaza explícitamente.
 */
export interface PublicSupabaseConfig {
  url: string;
  anonKey: string;
}

export type SupabaseConfigResult =
  | { status: "ok"; config: PublicSupabaseConfig }
  | { status: "missing" }
  | { status: "invalid"; message: string };

const UrlSchema = z
  .string()
  .trim()
  .url()
  .refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1";
  }, "La URL de Supabase debe usar https.");

function decodeJwtRole(token: string): string | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

/** true si la clave es de servidor (no debe exponerse nunca en una app cliente). */
export function isSecretSupabaseKey(key: string): boolean {
  return key.startsWith("sb_secret_") || decodeJwtRole(key) === "service_role";
}

export function readPublicSupabaseConfig(raw: { url?: string | undefined; anonKey?: string | undefined }): SupabaseConfigResult {
  const url = raw.url?.trim() ?? "";
  const anonKey = raw.anonKey?.trim() ?? "";
  if (!url && !anonKey) return { status: "missing" };
  if (!url || !anonKey) return { status: "invalid", message: "Falta la URL o la clave pública de Supabase." };

  const parsedUrl = UrlSchema.safeParse(url);
  if (!parsedUrl.success) return { status: "invalid", message: parsedUrl.error.issues[0]?.message ?? "URL no válida." };
  if (isSecretSupabaseKey(anonKey)) {
    return {
      status: "invalid",
      message: "Se ha configurado una clave SECRETA de Supabase en la app. Usa la clave anon/publishable y revoca la secreta.",
    };
  }
  if (anonKey.length < 20) return { status: "invalid", message: "La clave pública de Supabase no parece válida." };
  return { status: "ok", config: { url: parsedUrl.data.replace(/\/+$/, ""), anonKey } };
}

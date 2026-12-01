import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readPublicSupabaseConfig, type SupabaseConfigResult } from "@veritas/validation";

export type VeritasSupabase = SupabaseClient;

export type SupabaseSetup =
  | { status: "ok"; client: VeritasSupabase }
  | { status: "missing" }
  | { status: "invalid"; message: string };

/**
 * Crea el cliente de Supabase a partir de la configuración pública.
 * Si no hay configuración, la app sigue funcionando sin cuentas (no es un error).
 * Si la configuración es incorrecta (p. ej. una clave secreta), se informa y NO se crea el cliente.
 */
export function createVeritasSupabase(raw: { url?: string | undefined; anonKey?: string | undefined }): SupabaseSetup {
  const config: SupabaseConfigResult = readPublicSupabaseConfig(raw);
  if (config.status !== "ok") return config;
  const client = createClient(config.config.url, config.config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  });
  return { status: "ok", client };
}

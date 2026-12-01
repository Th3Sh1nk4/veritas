import { parsePreferences, type UserPreferences } from "@veritas/validation";
import type { VeritasSupabase } from "./client";

/** Fila de user_data.user_preferences (nombres de columna en snake_case). */
interface PreferencesRow {
  user_id: string;
  theme: string;
  text_size: string;
  motion: string;
  reading_level: string;
  high_contrast: boolean;
  updated_at?: string;
}

export function rowToPreferences(row: PreferencesRow): UserPreferences {
  return parsePreferences({
    theme: row.theme,
    textSize: row.text_size,
    motion: row.motion,
    readingLevel: row.reading_level,
    highContrast: row.high_contrast,
  });
}

export function preferencesToRow(userId: string, prefs: UserPreferences): PreferencesRow {
  return {
    user_id: userId,
    theme: prefs.theme,
    text_size: prefs.textSize,
    motion: prefs.motion,
    reading_level: prefs.readingLevel,
    high_contrast: prefs.highContrast,
  };
}

/** Lee las preferencias guardadas en la cuenta. null si todavía no hay ninguna. */
export async function fetchRemotePreferences(client: VeritasSupabase, userId: string): Promise<UserPreferences | null> {
  const { data, error } = await client
    .schema("user_data")
    .from("user_preferences")
    .select("user_id, theme, text_size, motion, reading_level, high_contrast")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`No se pudieron leer las preferencias: ${error.message}`);
  return data ? rowToPreferences(data as PreferencesRow) : null;
}

export async function saveRemotePreferences(client: VeritasSupabase, userId: string, prefs: UserPreferences): Promise<void> {
  const { error } = await client
    .schema("user_data")
    .from("user_preferences")
    .upsert(preferencesToRow(userId, prefs), { onConflict: "user_id" });
  if (error) throw new Error(`No se pudieron guardar las preferencias: ${error.message}`);
}

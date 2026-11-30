import { z } from "zod";

/**
 * Preferencias de la persona usuaria.
 * Deliberadamente NO contiene ningún dato sobre ideología, intereses políticos o perfil.
 */
export const ThemePreference = z.enum(["system", "light", "dark"]);
export const TextSize = z.enum(["normal", "grande", "muy-grande"]);
export const MotionPreference = z.enum(["system", "reduced", "full"]);
/** Los tres niveles del modo de lectura fácil. */
export const ReadingLevel = z.enum(["resumen", "sencilla", "completa"]);

export const UserPreferencesSchema = z.object({
  theme: ThemePreference.default("system"),
  textSize: TextSize.default("normal"),
  motion: MotionPreference.default("system"),
  readingLevel: ReadingLevel.default("sencilla"),
  highContrast: z.boolean().default(false),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const DEFAULT_PREFERENCES: UserPreferences = UserPreferencesSchema.parse({});

/**
 * Lee preferencias de una fuente no confiable (localStorage, red…).
 * Nunca lanza: si los datos son inválidos devuelve los valores por defecto
 * y conserva los campos que sí sean válidos.
 */
export function parsePreferences(input: unknown): UserPreferences {
  if (typeof input !== "object" || input === null) return DEFAULT_PREFERENCES;
  const raw = input as Record<string, unknown>;
  const result: UserPreferences = { ...DEFAULT_PREFERENCES };
  const fields = UserPreferencesSchema.shape;
  for (const key of Object.keys(fields) as (keyof UserPreferences)[]) {
    const parsed = fields[key].safeParse(raw[key]);
    if (parsed.success) (result as Record<string, unknown>)[key] = parsed.data;
  }
  return result;
}

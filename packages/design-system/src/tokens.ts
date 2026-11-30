/**
 * Tokens de color de VERITAS.
 *
 * Fuente de verdad para las pruebas de contraste. Los mismos valores están en `theme.css`;
 * una prueba automática comprueba que ambos archivos no se desincronizan.
 *
 * Paleta de marca:
 *   Azul pizarra #293746 · Marfil suave #EAE7DF · Verde salvia #A9B7AE
 *   Dorado suave #C7A875 · Blanco cálido #F5F3ED · Gris azulado #667583
 *
 * Los colores de veredicto están desaturados a propósito: no deben recordar a ningún
 * partido político y nunca se usan sin su etiqueta y su icono.
 */
export const BRAND_PALETTE = {
  slate: "#293746",
  ivory: "#EAE7DF",
  sage: "#A9B7AE",
  gold: "#C7A875",
  warmWhite: "#F5F3ED",
  blueGrey: "#667583",
} as const;

export type ThemeName = "light" | "dark";

export interface ThemeTokens {
  background: string;
  backgroundRaised: string;
  surface: string;
  foreground: string;
  mutedForeground: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  /** Borde de controles interactivos (campos, botones secundarios): debe alcanzar 3:1. */
  borderStrong: string;
  focusRing: string;
  tonePositive: string;
  toneNegative: string;
  toneWarning: string;
  tonePartial: string;
  toneContext: string;
  toneNeutral: string;
  toneDated: string;
}

export const THEMES: Record<ThemeName, ThemeTokens> = {
  light: {
    background: "#EAE7DF",
    backgroundRaised: "#F5F3ED",
    surface: "#F5F3ED",
    foreground: "#293746",
    mutedForeground: "#4F5D6A",
    primary: "#293746",
    primaryForeground: "#F5F3ED",
    accent: "#C7A875",
    borderStrong: "#667583",
    focusRing: "#293746",
    tonePositive: "#2F5D4A",
    toneNegative: "#8A3B2E",
    toneWarning: "#6E5210",
    tonePartial: "#55531C",
    toneContext: "#46506E",
    toneNeutral: "#4F5D6A",
    toneDated: "#664F3F",
  },
  dark: {
    background: "#1F2A36",
    backgroundRaised: "#24303D",
    surface: "#293746",
    foreground: "#EAE7DF",
    mutedForeground: "#B6C2BA",
    primary: "#C7A875",
    primaryForeground: "#1F2A36",
    accent: "#C7A875",
    borderStrong: "#7D8B98",
    focusRing: "#C7A875",
    tonePositive: "#93C8AC",
    toneNegative: "#EBA696",
    toneWarning: "#E2C27A",
    tonePartial: "#D3CF8C",
    toneContext: "#B0BCDD",
    toneNeutral: "#B6C2BA",
    toneDated: "#D2B9A2",
  },
};

export const TONE_KEYS = [
  "tonePositive",
  "toneNegative",
  "toneWarning",
  "tonePartial",
  "toneContext",
  "toneNeutral",
  "toneDated",
] as const satisfies readonly (keyof ThemeTokens)[];

/** Porcentaje del color de tono que se mezcla con la superficie para el fondo de las insignias. */
export const TONE_TINT_PERCENT = 14;

/** Convierte camelCase en el nombre de la variable CSS: mutedForeground → --v-muted-foreground */
export function cssVarName(token: keyof ThemeTokens): string {
  return `--v-${token.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
}

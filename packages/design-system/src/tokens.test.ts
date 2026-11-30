import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  THEMES,
  TONE_KEYS,
  TONE_TINT_PERCENT,
  WCAG_AA_TEXT,
  WCAG_NON_TEXT,
  contrastRatio,
  cssVarName,
  mix,
  type ThemeName,
} from "./index";

const css = readFileSync(fileURLToPath(new URL("./theme.css", import.meta.url)), "utf8");

function cssBlock(name: ThemeName): Record<string, string> {
  const match = css.match(new RegExp(`/\\* tokens:${name} \\*/[\\s\\S]*?\\{([\\s\\S]*?)/\\* end \\*/`));
  if (!match?.[1]) throw new Error(`Bloque tokens:${name} no encontrado en theme.css`);
  return Object.fromEntries(
    [...match[1].matchAll(/(--v-[a-z-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1]!, m[2]!.toUpperCase()]),
  );
}

describe.each(["light", "dark"] as const)("tema %s", (name) => {
  const t = THEMES[name];
  /** Fondos sobre los que puede aparecer texto (incluye el halo dorado del fondo, el peor caso). */
  const backgrounds = [t.background, t.backgroundRaised, t.surface, mix(t.accent, t.background, 18)];

  it("theme.css coincide con tokens.ts", () => {
    const block = cssBlock(name);
    for (const [key, value] of Object.entries(t)) {
      expect(block[cssVarName(key as keyof typeof t)], key).toBe(value.toUpperCase());
    }
  });

  it("el texto principal y secundario cumple WCAG AA (4,5:1)", () => {
    for (const bg of backgrounds) {
      expect(contrastRatio(t.foreground, bg)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      expect(contrastRatio(t.mutedForeground, bg)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    }
  });

  it("el botón principal cumple WCAG AA", () => {
    expect(contrastRatio(t.primaryForeground, t.primary)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
  });

  it("los bordes de controles y el foco alcanzan 3:1", () => {
    for (const bg of [t.background, t.surface]) {
      expect(contrastRatio(t.borderStrong, bg)).toBeGreaterThanOrEqual(WCAG_NON_TEXT);
      expect(contrastRatio(t.focusRing, bg)).toBeGreaterThanOrEqual(WCAG_NON_TEXT);
    }
  });

  it.each(TONE_KEYS)("el tono %s es legible sobre su insignia y sobre el fondo", (tone) => {
    const color = t[tone];
    const badgeBg = mix(color, t.surface, TONE_TINT_PERCENT);
    expect(contrastRatio(color, badgeBg)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    for (const bg of backgrounds) {
      expect(contrastRatio(color, bg)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    }
  });
});

describe("contraste", () => {
  it("calcula valores de referencia de WCAG", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 1);
  });
});

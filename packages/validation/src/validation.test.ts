import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  PublicUrlSchema,
  VerificationInputSchema,
  detectVerificationInput,
  parsePreferences,
} from "./index";

describe("preferencias", () => {
  it("devuelve valores por defecto ante datos inválidos", () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences("basura")).toEqual(DEFAULT_PREFERENCES);
  });

  it("conserva los campos válidos y descarta los inválidos", () => {
    const prefs = parsePreferences({ theme: "dark", textSize: "enorme", readingLevel: "resumen" });
    expect(prefs.theme).toBe("dark");
    expect(prefs.textSize).toBe("normal");
    expect(prefs.readingLevel).toBe("resumen");
  });

  it("ignora campos desconocidos (no se almacenan datos no previstos)", () => {
    const prefs = parsePreferences({ theme: "light", ideologia: "x" });
    expect(prefs).not.toHaveProperty("ideologia");
  });
});

describe("entrada del verificador", () => {
  it("detecta URL y texto", () => {
    expect(detectVerificationInput("https://www.boe.es/")).toEqual({ kind: "url", url: "https://www.boe.es/" });
    expect(detectVerificationInput("  Los salarios han subido un 20 %  ").kind).toBe("text");
  });

  it("rechaza textos vacíos o demasiado cortos", () => {
    expect(VerificationInputSchema.safeParse({ kind: "text", text: "  " }).success).toBe(false);
    expect(VerificationInputSchema.safeParse({ kind: "text", text: "Hola mundo" }).success).toBe(true);
  });

  it("acepta URL públicas https", () => {
    expect(PublicUrlSchema.safeParse("https://www.ine.es/").success).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "file:///C:/Windows/win.ini",
    "http://localhost:3000",
    "http://127.0.0.1/admin",
    "http://192.168.1.1",
    "http://10.0.0.5",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "https://user:pass@example.com",
    "no es una url",
  ])("rechaza destinos peligrosos o privados: %s", (url) => {
    expect(PublicUrlSchema.safeParse(url).success).toBe(false);
  });
});

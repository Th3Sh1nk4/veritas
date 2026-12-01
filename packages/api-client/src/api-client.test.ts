import { DEFAULT_PREFERENCES } from "@veritas/validation";
import { describe, expect, it } from "vitest";
import { authErrorMessage, createVeritasSupabase, preferencesToRow, rowToPreferences } from "./index";

describe("cliente Supabase", () => {
  it("sin configuración, la app funciona sin cuentas", () => {
    expect(createVeritasSupabase({})).toEqual({ status: "missing" });
  });

  it("se niega a crear un cliente con una clave secreta", () => {
    const r = createVeritasSupabase({ url: "https://abcd.supabase.co", anonKey: "sb_secret_0123456789abcdefghij" });
    expect(r.status).toBe("invalid");
  });

  it("crea el cliente con una configuración válida (sin conectarse todavía)", () => {
    const r = createVeritasSupabase({ url: "https://abcd.supabase.co", anonKey: "sb_publishable_0123456789abcdefghij" });
    expect(r.status).toBe("ok");
  });
});

describe("conversión de preferencias", () => {
  it("ida y vuelta sin pérdidas", () => {
    const prefs = { ...DEFAULT_PREFERENCES, theme: "dark" as const, textSize: "grande" as const, highContrast: true };
    expect(rowToPreferences(preferencesToRow("u1", prefs))).toEqual(prefs);
  });

  it("valores desconocidos de la base de datos vuelven a los predeterminados", () => {
    const row = { ...preferencesToRow("u1", DEFAULT_PREFERENCES), theme: "neón" };
    expect(rowToPreferences(row).theme).toBe("system");
  });
});

describe("mensajes de error de acceso", () => {
  it.each([
    [{ code: "invalid_credentials" }, "El correo o la contraseña no son correctos."],
    [{ code: "email_not_confirmed" }, /confirmado tu correo/],
    [{ status: 429 }, /demasiados intentos/],
    [{ message: "Failed to fetch" }, /conexión/],
    [{ code: "algo_nuevo" }, /No se ha podido completar/],
  ])("%o", (error, expected) => {
    expect(authErrorMessage(error)).toMatch(expected);
  });
});

import { describe, expect, it } from "vitest";
import { isSecretSupabaseKey, readPublicSupabaseConfig } from "./env";

const jwt = (payload: object) => `xx.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.yy`;

describe("configuración pública de Supabase", () => {
  it("indica que falta cuando no hay nada configurado", () => {
    expect(readPublicSupabaseConfig({})).toEqual({ status: "missing" });
    expect(readPublicSupabaseConfig({ url: " ", anonKey: "" })).toEqual({ status: "missing" });
  });

  it("acepta una URL https y una clave publishable", () => {
    const r = readPublicSupabaseConfig({ url: "https://abcd.supabase.co/", anonKey: "sb_publishable_0123456789abcdef" });
    expect(r).toEqual({ status: "ok", config: { url: "https://abcd.supabase.co", anonKey: "sb_publishable_0123456789abcdef" } });
  });

  it("acepta una clave anon con formato JWT", () => {
    const r = readPublicSupabaseConfig({ url: "https://abcd.supabase.co", anonKey: jwt({ role: "anon", iss: "supabase" }) });
    expect(r.status).toBe("ok");
  });

  it("rechaza http salvo en local", () => {
    expect(readPublicSupabaseConfig({ url: "http://abcd.supabase.co", anonKey: "sb_publishable_0123456789abcdef" }).status).toBe("invalid");
    expect(readPublicSupabaseConfig({ url: "http://127.0.0.1:54321", anonKey: "sb_publishable_0123456789abcdef" }).status).toBe("ok");
  });

  it("rechaza las claves secretas (service_role) para que nunca lleguen al cliente", () => {
    expect(isSecretSupabaseKey("sb_secret_abc")).toBe(true);
    expect(isSecretSupabaseKey(jwt({ role: "service_role" }))).toBe(true);
    const r = readPublicSupabaseConfig({ url: "https://abcd.supabase.co", anonKey: jwt({ role: "service_role" }) });
    expect(r.status).toBe("invalid");
    if (r.status === "invalid") expect(r.message).toMatch(/SECRETA/);
  });

  it("detecta configuraciones incompletas", () => {
    expect(readPublicSupabaseConfig({ url: "https://abcd.supabase.co" }).status).toBe("invalid");
  });
});

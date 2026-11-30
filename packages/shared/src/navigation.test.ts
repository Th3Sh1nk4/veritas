import { describe, expect, it } from "vitest";
import { PRIMARY_NAV, SECONDARY_NAV, SECTIONS, sectionForPath } from "./navigation";

describe("navegación compartida", () => {
  it("resuelve la sección activa a partir de la ruta", () => {
    expect(sectionForPath("/")?.id).toBe("inicio");
    expect(sectionForPath("/verificar")?.id).toBe("verificar");
    expect(sectionForPath("/verificar/")?.id).toBe("verificar");
    expect(sectionForPath("/historia/guerra-civil")?.id).toBe("historia");
    expect(sectionForPath("/no-existe")).toBeUndefined();
  });

  it("no confunde rutas con prefijo común", () => {
    expect(sectionForPath("/datosx")).toBeUndefined();
  });

  it("contiene los ocho apartados principales en el orden acordado", () => {
    expect(PRIMARY_NAV).toEqual([
      "inicio",
      "verificar",
      "actualidad",
      "legislacion",
      "historia",
      "pensamiento-critico",
      "biblioteca",
      "datos",
    ]);
    expect(SECONDARY_NAV).toContain("donaciones");
  });

  it("todas las rutas son únicas", () => {
    const paths = Object.values(SECTIONS).map((s) => s.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { AuthProvider, CATEGORY_LABEL, LIBRARY, LibraryScreen, PreferencesProvider, searchLibrary } from "./index";

function renderLibrary() {
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <LibraryScreen />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("selección de la biblioteca", () => {
  it("identificadores únicos, categoría válida y años plausibles", () => {
    expect(new Set(LIBRARY.map((b) => b.id)).size).toBe(LIBRARY.length);
    for (const b of LIBRARY) {
      expect(CATEGORY_LABEL[b.category], b.id).toBeDefined();
      expect(b.year, b.id).toBeGreaterThan(1500);
      expect(b.year, b.id).toBeLessThanOrEqual(2026);
      expect(b.about.length, b.id).toBeGreaterThan(30);
      if (b.wikidata) expect(b.wikidata).toMatch(/^Q\d+$/);
    }
  });

  it("incluye las obras que se responden entre sí (pluralidad)", () => {
    const ids = new Set(LIBRARY.map((b) => b.id));
    for (const pair of [["burke-reflexiones", "paine-derechos"], ["marx-manifiesto", "hayek-servidumbre"], ["rawls-justicia", "nozick-anarquia"]]) {
      for (const id of pair) expect(ids.has(id), id).toBe(true);
    }
  });

  it("la búsqueda ignora tildes y mayúsculas y busca en autor y título original", () => {
    expect(searchLibrary("ORWELL").map((b) => b.id)).toEqual(["orwell-1984"]);
    expect(searchLibrary("on liberty").map((b) => b.id)).toEqual(["mill-libertad"]);
    expect(searchLibrary("rebelion").map((b) => b.id)).toEqual(["ortega-rebelion"]);
    expect(searchLibrary("  ")).toHaveLength(LIBRARY.length);
  });
});

describe("pantalla de la biblioteca", () => {
  it("muestra los criterios, las cuatro secciones y todos los libros", () => {
    renderLibrary();
    expect(screen.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeInTheDocument();
    expect(screen.getByText(/no significa que VERITAS comparta sus ideas/)).toBeInTheDocument();
    for (const c of Object.values(CATEGORY_LABEL)) expect(screen.getByRole("heading", { level: 2, name: c.title })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(LIBRARY.length);
  });

  it("cada libro enlaza a catálogos externos que se abren aparte, sin reproducir el libro", () => {
    renderLibrary();
    const card = screen.getByRole("heading", { level: 3, name: "Sobre la libertad" }).closest("li")!;
    expect(card).toHaveTextContent(/John Stuart Mill · 1859/);
    const links = within(card).getAllByRole("link");
    const hrefs = links.map((a) => new URL(a.getAttribute("href")!).host);
    expect(hrefs).toEqual(["catalogo.bne.es", "openlibrary.org", "www.wikidata.org"]);
    for (const a of links) expect(a).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("filtra por búsqueda y lo anuncia", async () => {
    const user = userEvent.setup();
    renderLibrary();
    await user.type(screen.getByLabelText("Buscar por título o autor"), "popper");
    expect(screen.getByText("2 libros")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
    await user.clear(screen.getByLabelText("Buscar por título o autor"));
    await user.type(screen.getByLabelText("Buscar por título o autor"), "zzz");
    expect(screen.getByText(/No hay ningún libro con «zzz»/)).toBeInTheDocument();
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderLibrary();
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

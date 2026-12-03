import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { AuthProvider, filterHistory, formatHistoryDate, HISTORY, HistoryScreen, PreferencesProvider } from "./index";

function renderHistory() {
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <HistoryScreen />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("datos de la línea del tiempo", () => {
  it("orden cronológico, identificadores únicos y cada fecha con una prueba", () => {
    expect(new Set(HISTORY.map((h) => h.id)).size).toBe(HISTORY.length);
    const dates = HISTORY.map((h) => h.date);
    expect([...dates].sort()).toEqual(dates);
    for (const h of HISTORY) {
      expect(h.date, h.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(h.wikidata, h.id).toMatch(/^Q\d+$/);
      expect(h.evidence.length, h.id).toBeGreaterThan(0);
      expect(h.links.length, h.id).toBeGreaterThan(0);
      for (const e of h.evidence) if (e.kind === "wikidata") expect(e.value, h.id).toBe(h.date);
    }
  });

  it("formatea las fechas en español y filtra por ámbito", () => {
    expect(formatHistoryDate("1812-03-18")).toBe("18 de marzo de 1812");
    expect(formatHistoryDate("2000-12-07")).toBe("7 de diciembre de 2000");
    expect(filterHistory("espana").every((h) => h.scope === "espana")).toBe(true);
    expect(filterHistory("espana").length + filterHistory("internacional").length).toBe(HISTORY.length);
  });
});

describe("pantalla de Historia", () => {
  it("muestra el criterio y todos los hitos en una lista ordenada", () => {
    renderHistory();
    expect(screen.getByRole("heading", { level: 1, name: "Historia" })).toBeInTheDocument();
    expect(screen.getByText(/Estatuto de Bayona/)).toBeInTheDocument();
    const list = screen.getAllByRole("list").find((l) => l.tagName === "OL")!;
    expect(within(list).getAllByRole("listitem")).toHaveLength(HISTORY.length);
    expect(within(list).getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
      "Declaración de los Derechos del Hombre y del Ciudadano",
    );
  });

  it("la Constitución de 1978 enlaza al texto dentro de VERITAS y al BOE", () => {
    renderHistory();
    const item = screen.getByRole("listitem", { name: "Constitución de 1978" });
    expect(item).toHaveTextContent("29 de diciembre de 1978");
    expect(within(item).getByRole("link", { name: "Leer el texto vigente en VERITAS" })).toHaveAttribute(
      "href",
      "/legislacion?id=BOE-A-1978-31229",
    );
    const boe = within(item).getByRole("link", { name: /Texto en el BOE/ });
    expect(boe).toHaveAttribute("target", "_blank");
    expect(boe).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("filtra por ámbito con botones y lo anuncia", async () => {
    const user = userEvent.setup();
    renderHistory();
    await user.click(screen.getByRole("button", { name: /^Internacional/ }));
    expect(screen.getByRole("button", { name: /^Internacional/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent(`${filterHistory("internacional").length} textos de ámbito internacional`);
    expect(screen.queryByRole("listitem", { name: "Constitución de 1812 (Constitución de Cádiz)" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Todo/ }));
    expect(screen.getByRole("listitem", { name: "Constitución de 1812 (Constitución de Cádiz)" })).toBeInTheDocument();
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderHistory();
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

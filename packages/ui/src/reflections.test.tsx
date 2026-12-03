import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import {
  AuthProvider,
  conceptById,
  DailyReflection,
  PreferencesProvider,
  QUESTIONS,
  QUOTES,
  REFLECTIONS,
  reflectionForDate,
} from "./index";

function renderCard(date: string) {
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <DailyReflection date={date} />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

/** Primera fecha (desde el 1 de enero de 2027) que muestra la reflexión indicada. */
function dateFor(id: string): string {
  for (let i = 0; i < REFLECTIONS.length; i++) {
    const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    if (reflectionForDate(d).id === id) return d;
  }
  throw new Error(id);
}

describe("contenido de la reflexión del día", () => {
  it("identificadores únicos; cada cita con fuente y fragmento comprobable dentro del texto", () => {
    expect(new Set(REFLECTIONS.map((r) => r.id)).size).toBe(REFLECTIONS.length);
    expect(REFLECTIONS).toHaveLength(QUOTES.length + QUESTIONS.length);
    for (const q of QUOTES) {
      expect(q.source.url, q.id).toMatch(/^https:\/\//);
      expect(q.year, q.id).toBeLessThanOrEqual(1978);
      const norm = (s: string) => s.toLowerCase().replace(/[.«»]/g, "");
      if (!q.text.includes("[…]")) expect(norm(q.text), q.id).toContain(norm(q.check));
    }
  });

  it("cada pregunta enlaza a una ficha que existe", () => {
    for (const q of QUESTIONS) expect(conceptById(q.conceptId), q.id).toBeDefined();
  });

  it("la misma fecha da la misma reflexión y en un ciclo salen todas", () => {
    expect(reflectionForDate("2026-12-04").id).toBe(reflectionForDate("2026-12-04").id);
    const seen = new Set<string>();
    for (let i = 0; i < REFLECTIONS.length; i++)
      seen.add(reflectionForDate(new Date(Date.UTC(2026, 11, 4 + i)).toISOString().slice(0, 10)).id);
    expect(seen.size).toBe(REFLECTIONS.length);
  });
});

describe("tarjeta de la reflexión del día", () => {
  it("una cita muestra autor, obra, año y la fuente donde se ha comprobado", () => {
    renderCard(dateFor("quijote-libertad"));
    expect(screen.getByRole("heading", { level: 2, name: "Reflexión del día" })).toBeInTheDocument();
    expect(screen.getByText(/La libertad, Sancho/)).toBeInTheDocument();
    expect(screen.getByText("Miguel de Cervantes")).toBeInTheDocument();
    expect(screen.getByText(/Don Quijote de la Mancha, segunda parte/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Instituto Cervantes/ });
    expect(link).toHaveAttribute("href", expect.stringContaining("cvc.cervantes.es"));
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("una pregunta se identifica como escrita por VERITAS y enlaza a su ficha", () => {
    renderCard(dateFor("p-mayoria"));
    expect(screen.getByText("Pregunta para pensar, escrita por VERITAS")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ficha relacionada/ })).toHaveAttribute("href", "/pensamiento-critico#mayoria");
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderCard(dateFor("ce-14"));
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { AuthProvider, CONCEPTS, conceptById, CriticalThinkingScreen, EXERCISES, FOUR_STEPS_REFS, PreferencesProvider, REFERENCES, searchConcepts } from "./index";

function renderScreen() {
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <CriticalThinkingScreen />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("contenido de pensamiento crítico", () => {
  it("identificadores únicos y cada concepto con al menos una referencia existente", () => {
    const ids = CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CONCEPTS) {
      expect(c.refs.length, c.id).toBeGreaterThan(0);
      for (const r of c.refs) expect(REFERENCES[r], `${c.id} → ${r}`).toBeDefined();
      expect(c.detect.length, c.id).toBeGreaterThan(0);
    }
    for (const r of FOUR_STEPS_REFS) expect(REFERENCES[r]).toBeDefined();
  });

  it("toda referencia citada se usa y todas las referencias se citan en algún sitio", () => {
    const used = new Set([...CONCEPTS.flatMap((c) => c.refs), ...FOUR_STEPS_REFS]);
    expect([...Object.keys(REFERENCES)].filter((r) => !used.has(r as never))).toEqual([]);
  });

  it("cada ejercicio tiene opciones existentes y la respuesta está entre ellas", () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EXERCISES) {
      expect(e.options).toContain(e.answer);
      expect(new Set(e.options).size).toBe(e.options.length);
      for (const o of e.options) expect(conceptById(o), `${e.id} → ${o}`).toBeDefined();
    }
  });

  it("los ejercicios cubren los tres tipos de concepto", () => {
    const kinds = new Set(EXERCISES.map((e) => conceptById(e.answer)!.kind));
    expect(kinds).toEqual(new Set(["falacia", "sesgo", "manipulacion"]));
  });

  it("las herramientas enlazadas son rutas internas de VERITAS", () => {
    for (const c of CONCEPTS.filter((x) => x.tool)) expect(c.tool!.href).toMatch(/^\/[a-z-]+$/);
  });

  it("la búsqueda ignora tildes y mayúsculas y busca en los otros nombres", () => {
    expect(searchConcepts("GRAFICO").map((c) => c.id)).toContain("grafico-enganoso");
    expect(searchConcepts("whataboutism").map((c) => c.id)).toEqual(["y-tu-mas"]);
    expect(searchConcepts("   ")).toHaveLength(CONCEPTS.length);
    expect(searchConcepts("zzzz")).toEqual([]);
  });
});

describe("pantalla de pensamiento crítico", () => {
  it("muestra el método, los tres catálogos y avisa de que los ejemplos son inventados", () => {
    renderScreen();
    expect(screen.getByRole("heading", { level: 1, name: "Pensamiento crítico" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Antes de compartir: cuatro pasos" })).toBeInTheDocument();
    for (const name of ["Falacias", "Sesgos cognitivos", "Técnicas de manipulación"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByText(/Todos los ejemplos son inventados/)).toBeInTheDocument();
  });

  it("filtra el catálogo y anuncia el número de resultados", async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.type(screen.getByLabelText("Buscar un concepto"), "anclaje");
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "Falacias" })).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("Buscar un concepto"));
    await user.type(screen.getByLabelText("Buscar un concepto"), "qwerty");
    expect(screen.getByText(/No hay ningún concepto con «qwerty»/)).toBeInTheDocument();
  });

  it("un ejercicio se responde, se corrige con explicación y lleva al siguiente", async () => {
    const user = userEvent.setup();
    renderScreen();
    const practice = within(screen.getByRole("region", { name: "Practica" }));
    expect(practice.getByText("Ejercicio 1 de 13")).toBeInTheDocument();

    await user.click(practice.getByRole("button", { name: "Comprobar" }));
    expect(practice.getByRole("alert")).toHaveTextContent("Elige una opción");

    await user.click(practice.getByRole("radio", { name: /Hombre de paja/ }));
    await user.click(practice.getByRole("button", { name: "Comprobar" }));
    expect(practice.getByText(/No es correcto\. La respuesta es: Ataque a la persona\./)).toBeInTheDocument();
    expect(practice.getByText(/La multa no tiene relación/)).toBeInTheDocument();
    for (const r of practice.getAllByRole("radio")) expect(r).toBeDisabled();

    await user.click(practice.getByRole("button", { name: "Siguiente ejercicio" }));
    expect(practice.getByText("Ejercicio 2 de 13")).toBeInTheDocument();
    await user.click(practice.getByRole("radio", { name: /Hombre de paja/ }));
    await user.click(practice.getByRole("button", { name: "Comprobar" }));
    expect(practice.getByText("Correcto.", { exact: false })).toBeInTheDocument();
  });

  it("al terminar muestra la puntuación y permite volver a empezar", async () => {
    const user = userEvent.setup();
    renderScreen();
    const practice = within(screen.getByRole("region", { name: "Practica" }));
    for (const e of EXERCISES) {
      await user.click(practice.getByRole("radio", { name: new RegExp(`^${conceptById(e.answer)!.name}`) }));
      await user.click(practice.getByRole("button", { name: "Comprobar" }));
      await user.click(practice.getByRole("button", { name: /Siguiente ejercicio|Ver resultado/ }));
    }
    expect(practice.getByText(`Has acertado ${EXERCISES.length} de ${EXERCISES.length}.`)).toBeInTheDocument();
    await user.click(practice.getByRole("button", { name: "Volver a empezar" }));
    expect(practice.getByText("Ejercicio 1 de 13")).toBeInTheDocument();
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderScreen();
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

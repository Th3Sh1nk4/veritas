import { EurostatClient, IneClient, INDICATORS, type IndicatorData } from "@veritas/source-connectors";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider, DataScreen, formatIndicatorValue, LineChart, niceTicks, PreferencesProvider, yearOnYear } from "./index";

/**
 * Respuestas SIMULADAS con el formato real del INE (DATOS_SERIE) y de Eurostat (JSON-stat).
 * Valores inventados para comprobar la pantalla; no son datos oficiales.
 */
function simulatedFetch() {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("servicios.ine.es")) {
      const quarters = [2024, 2025, 2026].flatMap((y) => [0, 3, 6, 9].map((m) => ({ y, m })));
      const data = quarters.map(({ y, m }, i) => ({
        Fecha: Date.UTC(y, m, 1),
        FK_TipoDato: i === quarters.length - 1 ? 3 : 1,
        FK_Periodo: 19 + m / 3,
        Anyo: y,
        Valor: 12 - i * 0.2,
        Secreto: false,
      }));
      return new Response(JSON.stringify({ COD: "X", Nombre: "Simulada", Data: data }), {
        headers: { "content-type": "application/json" },
      });
    }
    const body = {
      label: "Simulada",
      updated: "2026-11-12T23:00:00+0100",
      id: ["geo", "time"],
      size: [1, 3],
      dimension: { geo: { category: { index: { ES: 0 } } }, time: { category: { index: { "2024-Q1": 0, "2025-Q1": 1, "2026-Q1": 2 } } } },
      value: { "0": 100, "1": 102, "2": 101 },
    };
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  });
}

function renderData(fetchImpl = simulatedFetch()) {
  const clients = {
    ine: new IneClient({ fetchImpl: fetchImpl as never, retries: 0 }),
    eurostat: new EurostatClient({ fetchImpl: fetchImpl as never, retries: 0 }),
  };
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <DataScreen clients={clients} />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("cálculos del explorador", () => {
  it("marcas de eje redondas", () => {
    expect(niceTicks(7.3, 26.9)).toEqual([5, 10, 15, 20, 25]);
    expect(niceTicks(-1, 10.8)).toEqual([-5, 0, 5, 10]);
  });

  it("las tasas se comparan en puntos y el resto en porcentaje, con el mismo periodo del año anterior", () => {
    const paro = INDICATORS.find((i) => i.id === "paro")!;
    const base = { source: "ine" as const, sourceUpdated: null, retrievedAt: "" };
    const pts = (vals: number[]) =>
      vals.map((v, i) => ({
        date: `${2025 + Math.floor(i / 4)}-${String((i % 4) * 3 + 1).padStart(2, "0")}-01`,
        label: `p${i}`,
        value: v,
        provisional: false,
      }));
    const rate: IndicatorData = { ...base, indicator: paro, points: pts([12, 11, 10, 9, 10.5]) };
    expect(yearOnYear(rate)).toEqual({ text: "−1,5 puntos", from: "p0" });
    const sal = INDICATORS.find((i) => i.id === "salarios")!;
    expect(yearOnYear({ ...base, indicator: sal, points: pts([2000, 2500, 2100, 2600, 2100]) })).toEqual({ text: "+5 %", from: "p0" });
  });

  it("formatea cada unidad en español", () => {
    expect(formatIndicatorValue({ format: "percent" }, 10.18)).toBe("10,18 %");
    expect(formatIndicatorValue({ format: "people" }, 49128297)).toBe("49,13 millones");
    expect(formatIndicatorValue({ format: "euros" }, 2512.68)).toMatch(/^2513\s€$/);
  });
});

describe("gráfico de líneas", () => {
  const points = [
    { label: "T1 2025", value: 10 },
    { label: "T2 2025", value: 11 },
    { label: "T3 2025", value: 12, provisional: true },
  ];

  it("se recorre con el teclado y anuncia el valor", () => {
    render(<LineChart points={points} title="Prueba" formatValue={(v) => `${v} %`} />);
    const chart = screen.getByRole("img", { name: "Prueba" });
    chart.focus();
    fireEvent.keyDown(chart, { key: "Home" });
    expect(screen.getByRole("status")).toHaveTextContent("10 %T1 2025");
    fireEvent.keyDown(chart, { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("12 %T3 2025 · provisional");
  });

  it("describe la serie para lectores de pantalla", () => {
    render(<LineChart points={points} title="Prueba" formatValue={(v) => `${v} %`} />);
    expect(screen.getByText(/de 10 % en T1 2025 a 12 % en T3 2025/)).toBeInTheDocument();
  });
});

describe("pantalla Datos y transparencia", () => {
  it("muestra el último dato, su periodo, si es provisional y la fuente", async () => {
    renderData();
    expect(await screen.findByText(/Último dato · T4 2026 \(provisional\)/)).toBeInTheDocument();
    expect(screen.getByText(/Elaboración propia con datos extraídos del sitio web del INE/)).toBeInTheDocument();
    expect(screen.getByText(/serie EPA423474/)).toBeInTheDocument();
    expect(screen.getByText(/No es lo mismo que el paro registrado/)).toBeInTheDocument();
  });

  it("al cambiar a un indicador de Eurostat muestra su fecha de actualización", async () => {
    renderData();
    await userEvent.click(screen.getByRole("radio", { name: /Deuda pública/ }));
    expect(await screen.findByText(/Actualizado por la fuente:/)).toBeInTheDocument();
    expect(screen.getByText(/Fuente: Eurostat/)).toBeInTheDocument();
  });

  it("el gasto público por funciones muestra la media de la UE del mismo año, pidiéndola a Eurostat", async () => {
    const fetchImpl = simulatedFetch();
    renderData(fetchImpl);
    await userEvent.click(screen.getByRole("radio", { name: /Gasto público en sanidad/ }));
    expect(await screen.findByText(/Media de la Unión Europea \(27 países\) en 2026/)).toBeInTheDocument();
    const urls = fetchImpl.mock.calls.map(([u]) => String(u));
    expect(urls.some((u) => u.includes("gov_10a_exp") && u.includes("geo=EU27_2020") && u.includes("cofog99=GF07"))).toBe(true);
  });

  it("comparar muestra un segundo gráfico, nunca dos escalas en el mismo", async () => {
    renderData();
    await screen.findByText(/Último dato · T4 2026/);
    await userEvent.selectOptions(screen.getByLabelText("Comparar con"), "poblacion");
    expect(await screen.findByText(/no se superponen en un mismo eje/)).toBeInTheDocument();
    expect(await screen.findAllByRole("img")).toHaveLength(2);
  });

  it("si la fuente falla, lo explica y permite reintentar", async () => {
    renderData(vi.fn(async () => new Response("caído", { status: 503 })));
    expect(await screen.findByRole("alert")).toHaveTextContent(/error temporal/);
    expect(screen.getByRole("button", { name: /Reintentar/ })).toBeInTheDocument();
  });

  it("los temas sin fuente se muestran como pendientes, sin datos", async () => {
    renderData();
    expect(screen.getByText(/Pensiones: número de pensionistas/)).toBeInTheDocument();
    expect(screen.getByText(/No se muestran datos hasta entonces/)).toBeInTheDocument();
  });

  it("no tiene infracciones de accesibilidad detectables", async () => {
    const { container } = renderData();
    await screen.findByText(/Último dato/);
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

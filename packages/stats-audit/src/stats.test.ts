import { describe, expect, it } from "vitest";
import {
  annualAverage,
  axisDistortion,
  compareRates,
  percentChange,
  perCapitaComparison,
  realChange,
  startYearSensitivity,
  StatsInputError,
  type Observation,
} from "./index";

/** Índice mensual SINTÉTICO para pruebas: crece un 1 % al año salvo saltos indicados. */
function syntheticIndex(years: Record<number, number>, partial: Record<number, number> = {}): Observation[] {
  const out: Observation[] = [];
  for (const [y, v] of Object.entries(years)) {
    const months = partial[Number(y)] ?? 12;
    for (let m = 1; m <= months; m++) out.push({ date: `${y}-${String(m).padStart(2, "0")}-01`, value: v });
  }
  return out;
}

describe("porcentajes frente a puntos porcentuales", () => {
  it("paro del 10 % al 12 % = 2 puntos y un 20 % relativo", () => {
    const r = compareRates(10, 12);
    expect(r.points).toBe(2);
    expect(r.relativePercent).toBe(20);
    expect(r.explanation).toMatch(/2,00 puntos porcentuales.*20,0 %/);
  });

  it("la variación desde cero no existe", () => {
    expect(percentChange(0, 5)).toBeNull();
  });
});

describe("nominal frente a real", () => {
  const ipc = syntheticIndex({ 2018: 80, 2019: 81, 2020: 81, 2021: 83, 2022: 90, 2023: 94, 2024: 97, 2025: 100 });

  it("una subida del 20 % con precios un 25 % más altos es una pérdida real", () => {
    const r = realChange({ amountFrom: 1000, yearFrom: 2018, amountTo: 1200, yearTo: 2025, priceIndex: ipc });
    expect(r.nominalChangePercent).toBe(20);
    expect(r.priceChangePercent).toBe(25);
    expect(r.realChangePercent).toBe(-4);
    expect(r.amountFromInToPrices).toBe(1250);
    expect(r.purchasingPowerDifference).toBe(-50);
    expect(r.verdict).toBe("losses");
    expect(r.summary).toMatch(/disminuye un 4,0 %/);
    expect(r.summary).toMatch(/harían falta 1250,00\s€/);
  });

  it("avisa cuando un año está incompleto", () => {
    const partial = syntheticIndex({ 2025: 100, 2026: 103 }, { 2026: 10 });
    const r = realChange({ amountFrom: 1000, yearFrom: 2025, amountTo: 1100, yearTo: 2026, priceIndex: partial });
    expect(r.warnings).toEqual([expect.objectContaining({ code: "incomplete_year", message: expect.stringMatching(/2026 solo tiene datos de 10 meses/) })]);
  });

  it("rechaza años sin datos con un mensaje que indica el rango disponible", () => {
    expect(() => realChange({ amountFrom: 1, yearFrom: 1990, amountTo: 2, yearTo: 2025, priceIndex: ipc })).toThrow(/2018–2025/);
  });

  it("rechaza entradas sin sentido", () => {
    expect(() => realChange({ amountFrom: 0, yearFrom: 2018, amountTo: 2, yearTo: 2025, priceIndex: ipc })).toThrow(StatsInputError);
    expect(() => realChange({ amountFrom: 1, yearFrom: 2018, amountTo: 2, yearTo: 2018, priceIndex: ipc })).toThrow(/distintos/);
  });

  it("la media anual ignora meses sin dato y marca si el año está completo", () => {
    const obs: Observation[] = [
      { date: "2024-01-01", value: 10 },
      { date: "2024-02-01", value: null },
      { date: "2024-03-01", value: 20 },
    ];
    expect(annualAverage(obs, 2024)).toEqual({ year: 2024, value: 15, months: 2, complete: false });
  });
});

describe("sensibilidad a la fecha de inicio", () => {
  it("avisa si el año elegido da el resultado más extremo entre los cercanos", () => {
    const ipc = syntheticIndex({ 2019: 80, 2020: 70, 2021: 82, 2022: 84, 2025: 100 });
    const r = startYearSensitivity({ amountFrom: 1, yearFrom: 2020, amountTo: 1, yearTo: 2025, priceIndex: ipc });
    expect(r.warning?.code).toBe("favourable_start");
  });

  it("no avisa si los años cercanos dan resultados parecidos", () => {
    const ipc = syntheticIndex({ 2019: 80, 2020: 80.2, 2021: 80.4, 2025: 100 });
    expect(startYearSensitivity({ amountFrom: 1, yearFrom: 2020, amountTo: 1, yearTo: 2025, priceIndex: ipc }).warning).toBeNull();
  });
});

describe("eje truncado", () => {
  it("barras de 100 frente a 110 con el eje en 90: la diferencia se ve 10 veces mayor", () => {
    const r = axisDistortion({ chart: "bars", valueFrom: 100, valueTo: 110, axisStart: 90 });
    expect(r.actualChangePercent).toBe(10);
    expect(r.visualChangePercent).toBe(100);
    expect(r.lieFactor).toBe(10);
    expect(r.material).toBe(true);
    expect(r.explanation).toMatch(/10,0 veces mayor/);
  });

  it("un eje que empieza en cero es fiel", () => {
    const r = axisDistortion({ chart: "bars", valueFrom: 100, valueTo: 110, axisStart: 0 });
    expect(r.lieFactor).toBe(1);
    expect(r.material).toBe(false);
  });

  it("en gráficos de líneas no se marca como engañoso, solo se informa", () => {
    const r = axisDistortion({ chart: "line", valueFrom: 100, valueTo: 110, axisStart: 90 });
    expect(r.material).toBe(false);
    expect(r.explanation).toMatch(/habitual/);
  });

  it("un truncamiento pequeño no se marca", () => {
    expect(axisDistortion({ chart: "bars", valueFrom: 100, valueTo: 110, axisStart: 20 }).material).toBe(false);
  });

  it("rechaza ejes imposibles", () => {
    expect(() => axisDistortion({ chart: "bars", valueFrom: 100, valueTo: 110, axisStart: 105 })).toThrow(StatsInputError);
  });
});

describe("total frente a por habitante", () => {
  it("un total que crece puede bajar por habitante", () => {
    const r = perCapitaComparison({ totalFrom: 1000, totalTo: 1050, populationFrom: 100, populationTo: 110 });
    expect(r.totalChangePercent).toBe(5);
    expect(r.perCapitaChangePercent).toBe(-4.55);
    expect(r.explanation).toMatch(/por habitante baja/);
  });
});

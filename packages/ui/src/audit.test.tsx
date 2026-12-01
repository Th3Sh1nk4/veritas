import { IneClient } from "@veritas/source-connectors";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { AuditScreen, AuthProvider, parseSpanishNumber, PreferencesProvider } from "./index";

/**
 * Respuesta SIMULADA con el formato real de DATOS_SERIE del INE: índice 80 en 2018 … 100 en 2025
 * y 2026 con solo 10 meses. No son datos reales; sirven para comprobar los cálculos en pantalla.
 */
function simulatedIneFetch() {
  const values: Record<number, number> = { 2018: 80, 2019: 81, 2020: 81, 2021: 83, 2022: 90, 2023: 94, 2024: 97, 2025: 100, 2026: 103 };
  const data = Object.entries(values).flatMap(([y, v]) =>
    Array.from({ length: y === "2026" ? 10 : 12 }, (_, m) => ({
      Fecha: Date.UTC(Number(y), m, 1),
      FK_TipoDato: 1,
      FK_Periodo: m + 1,
      Anyo: Number(y),
      Valor: v,
      Secreto: false,
    })),
  );
  const body = JSON.stringify({ COD: "IPC290751", Nombre: "Nacional. Índice general. Índice. ", Data: data });
  return vi.fn(async () => new Response(body, { headers: { "content-type": "application/json;charset=UTF-8" } }));
}

function renderAudit(fetchImpl: ReturnType<typeof vi.fn>) {
  const client = new IneClient({ fetchImpl: fetchImpl as never, retries: 0 });
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <AuditScreen ineClient={client} />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("números escritos en español", () => {
  it.each([
    ["1.500", 1500],
    ["1500,50", 1500.5],
    ["1.234.567,8", 1234567.8],
    ["1200.5", 1200.5],
    ["12 %", 12],
    ["abc", null],
    ["", null],
  ])("%s → %s", (raw, expected) => {
    expect(parseSpanishNumber(raw)).toBe(expected);
  });
});

describe("¿Han subido de verdad?", () => {
  it("calcula el poder adquisitivo con el IPC y cita al INE", async () => {
    renderAudit(simulatedIneFetch());
    const tool = (await screen.findByRole("heading", { name: "¿Han subido de verdad?" })).closest("div")!;
    await screen.findByText("Poder adquisitivo");
    // Valores por defecto: 1.500 € en 2018 → 1.800 € en 2025; precios +25 % → real −4 %.
    expect(within(tool).getByText("+20,0 %")).toBeInTheDocument();
    expect(within(tool).getByText("+25,0 %")).toBeInTheDocument();
    expect(within(tool).getByText("-4,0 %")).toBeInTheDocument();
    // Los euros deben leerse bien: «1.500» son mil quinientos, no 1,5.
    expect(within(tool).getByText(/harían falta 1875,00\s€/)).toBeInTheDocument();
    expect(within(tool).getByText(/Elaboración propia con datos extraídos del sitio web del INE/)).toBeInTheDocument();
  });

  it("avisa de que el año en curso está incompleto", async () => {
    renderAudit(simulatedIneFetch());
    const yearTo = await screen.findByLabelText("Año final");
    await userEvent.selectOptions(yearTo, "2026");
    expect(await screen.findByText(/2026 solo tiene datos de 10 meses/)).toBeInTheDocument();
  });

  it("si el INE no responde, lo dice y permite reintentar", async () => {
    const failing = vi.fn(async () => new Response("caído", { status: 503 }));
    renderAudit(failing);
    // Cada bloque que depende del INE (herramienta y caso de estudio) avisa y ofrece reintentar.
    const alerts = await screen.findAllByRole("alert");
    expect(alerts.every((a) => /error temporal/.test(a.textContent ?? ""))).toBe(true);
    expect(screen.getAllByRole("button", { name: /Reintentar/ }).length).toBe(alerts.length);
  });
});

describe("¿Engaña este gráfico?", () => {
  it("con barras de 100 a 110 y el eje en 90, la exageración es ×10", async () => {
    renderAudit(simulatedIneFetch());
    expect(await screen.findByText("× 10,0")).toBeInTheDocument();
    expect(screen.getByText(/la diferencia se ve 10,0 veces mayor/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Como se ve en el gráfico/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Con el eje desde cero/ })).toBeInTheDocument();
  });

  it("explica el error si el eje empieza por encima de los datos", async () => {
    renderAudit(simulatedIneFetch());
    const axis = screen.getByLabelText("El eje empieza en");
    await userEvent.clear(axis);
    await userEvent.type(axis, "105");
    expect(await screen.findByText(/El eje debe empezar por debajo/)).toBeInTheDocument();
  });
});

describe("¿Porcentaje o puntos?", () => {
  it("del 10 % al 12 % son 2 puntos y un 20 % relativo", async () => {
    renderAudit(simulatedIneFetch());
    const tool = screen.getByRole("heading", { name: "¿Porcentaje o puntos?" }).closest("div")!;
    expect(within(tool).getByText("+2 p. p.")).toBeInTheDocument();
    expect(within(tool).getByText("+20,0 %")).toBeInTheDocument();
  });
});

describe("accesibilidad", () => {
  it("la pantalla de auditoría no tiene infracciones detectables", async () => {
    const { container } = renderAudit(simulatedIneFetch());
    await screen.findByText("Poder adquisitivo");
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("caso de estudio: fijos discontinuos", () => {
  /** Series SIMULADAS con el formato real del INE (valores inventados para probar la pantalla). */
  function caseFetch() {
    const quarters = (from: number, to: number) =>
      Array.from({ length: (to - from + 1) * 4 }, (_, i) => ({ y: from + Math.floor(i / 4), q: (i % 4) + 1 }));
    const series = (code: string, value: (y: number, q: number) => number) =>
      JSON.stringify({
        COD: code,
        Nombre: code,
        Data: quarters(2016, 2026).filter(({ y, q }) => y < 2026 || q <= 3).map(({ y, q }) => ({
          Fecha: Date.UTC(y, (q - 1) * 3, 1),
          FK_TipoDato: 1,
          FK_Periodo: 18 + q,
          Anyo: y,
          Valor: value(y, q),
          Secreto: false,
        })),
      });
    return vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      const body = url.includes("EPA416748")
        ? series("EPA416748", (y) => (y <= 2021 ? 330 : 640))
        : url.includes("EPA423474")
          ? series("EPA423474", (y, q) => (y <= 2021 ? (q === 1 ? 16 : 14.7) : q === 1 ? 10.8 : 10.2))
          : series("IPC290751", () => 100);
      return new Response(body, { headers: { "content-type": "application/json" } });
    });
  }

  it("calcula las cifras con datos del INE y separa lo verificado de lo pendiente", async () => {
    renderAudit(caseFetch());
    expect(await screen.findByText(/en el tercer trimestre de 2021 había unas 330\.000 personas/)).toBeInTheDocument();
    expect(screen.getByText(/640\.000 personas \(94 % más que en 2021\)/)).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /1\.º \(invierno\) 16 % 10,8 % \(T1 2026\)/ })).toBeInTheDocument();
    expect(screen.getByText("Lo que no hemos podido verificar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /BOE-A-1985-4112/ })).toHaveAttribute("href", "https://www.boe.es/diario_boe/txt.php?id=BOE-A-1985-4112");
    expect(screen.getByText("No demostrado")).toBeInTheDocument();
    expect(screen.getByText("Evidencia insuficiente")).toBeInTheDocument();
  });
});

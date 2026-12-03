import type { InvestigationSummary } from "@veritas/api-client";
import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { formatElapsed, Progress } from "./index";

/** Estados SIMULADOS de una investigación (para probar la pantalla de progreso). */
const base: InvestigationSummary = {
  id: "00000000-0000-4000-8000-000000000001",
  status: "running",
  stage: "validating",
  input_kind: "text",
  input_text: "El paro ha bajado",
  input_url: null,
  current_version: 0,
  error_message: null,
  created_at: new Date(Date.now() - 95_000).toISOString(),
  started_at: new Date(Date.now() - 80_000).toISOString(),
  finished_at: null,
  progress: 71,
  progress_detail: "Comprobando fuentes: 4 de 9",
};

describe("progreso de una investigación", () => {
  it("muestra el paso, el porcentaje aproximado, el detalle real y el tiempo transcurrido", () => {
    render(<Progress inv={base} queuePosition={null} />);
    expect(screen.getByText(/Paso 4 de 6: Comprobando que las citas existen/)).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Progreso aproximado de la investigación" });
    expect(bar).toHaveAttribute("aria-valuenow", "71");
    expect(screen.getByRole("status")).toHaveTextContent("Comprobando fuentes: 4 de 9");
    expect(screen.getByText(/En marcha desde hace 1 min 2\d s/)).toBeInTheDocument();
    expect(screen.getByText(/El porcentaje es aproximado/)).toBeInTheDocument();
  });

  it("en cola indica cuántas investigaciones hay por delante y no inventa un porcentaje", () => {
    render(<Progress inv={{ ...base, status: "queued", stage: null, progress: 0, progress_detail: null, started_at: null }} queuePosition={2} />);
    expect(screen.getByRole("heading", { name: "En cola" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Hay 2 investigaciones por delante.");
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("nunca muestra el 100 % mientras sigue en curso", () => {
    render(<Progress inv={{ ...base, progress: 100 }} queuePosition={null} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "99");
  });

  it("formatea el tiempo transcurrido", () => {
    expect(formatElapsed(42_000)).toBe("42 s");
    expect(formatElapsed(125_000)).toBe("2 min 5 s");
  });

  it("no tiene infracciones de accesibilidad detectables", async () => {
    const { container } = render(<Progress inv={base} queuePosition={null} />);
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("motor inactivo y errores", () => {
  it("si el motor no está activo, lo dice claramente en lugar de dejar la cola esperando sin explicación", () => {
    render(<Progress inv={{ ...base, status: "queued", stage: null, progress: 0, progress_detail: null }} queuePosition={0} engineActive={false} />);
    expect(screen.getByText(/El motor de verificación no está activo ahora mismo/)).toBeInTheDocument();
  });

  it("si el estado del motor es desconocido no muestra el aviso", () => {
    render(<Progress inv={{ ...base, status: "queued", stage: null }} queuePosition={0} engineActive={null} />);
    expect(screen.queryByText(/no está activo/)).not.toBeInTheDocument();
  });

  it("los errores de carga distinguen la conexión del servidor", async () => {
    const { describeLoadError } = await import("@veritas/api-client");
    expect(describeLoadError(new Error("TypeError: Failed to fetch"))).toMatch(/No hay conexión/);
    expect(describeLoadError(new Error('column investigations.progress does not exist'))).toMatch(/El servidor de VERITAS ha respondido con un error/);
  });
});

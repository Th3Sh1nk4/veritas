import { BoeClient, BoeTextClient } from "@veritas/source-connectors";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider, LegislationScreen, PreferencesProvider } from "./index";

/** Respuestas REALES del BOE capturadas el 2026-12-01/02 (ver packages/source-connectors/test/fixtures). */
// En el entorno jsdom import.meta.url apunta a /@fs/…: se resuelve desde el directorio del paquete.
const fixture = (name: string) => readFileSync(join(process.cwd(), "../source-connectors/test/fixtures", name), "utf8");

function boeFetch(overrides: Record<string, () => Response> = {}) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    for (const [k, fn] of Object.entries(overrides)) if (url.includes(k)) return fn();
    const xml = (f: string) => new Response(fixture(f), { headers: { "content-type": "application/xml" } });
    const json = (f: string) => new Response(fixture(f), { headers: { "content-type": "application/json" } });
    if (url.endsWith("/metadatos")) return json("boe-metadatos-constitucion.json");
    if (url.endsWith("/texto/indice")) return xml("boe-indice-constitucion.xml");
    if (url.endsWith("/texto/bloque/a1")) return xml("boe-bloque-constitucion-a1.xml");
    if (url.endsWith("/texto/bloque/a135")) return xml("boe-bloque-constitucion-a135.xml");
    if (url.endsWith("/analisis")) return xml("boe-analisis-constitucion.xml");
    if (url.includes("legislacion-consolidada?")) return json("boe-consolidada-lista.json");
    throw new Error(`URL no prevista: ${url}`);
  });
}

function renderLeg(normId?: string, fetchImpl = boeFetch()) {
  const opts = { fetchImpl: fetchImpl as never, retries: 0 };
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <LegislationScreen normId={normId} clients={{ boe: new BoeClient(opts), text: new BoeTextClient(opts) }} />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("ficha de una norma", () => {
  it("muestra la Constitución como vigente, con fechas y enlaces oficiales", async () => {
    renderLeg("BOE-A-1978-31229");
    expect(await screen.findByRole("heading", { name: "Constitución Española." })).toBeInTheDocument();
    expect(screen.getByText("Vigente")).toBeInTheDocument();
    // Publicada y en vigor el mismo día.
    expect(screen.getAllByText("29 de diciembre de 1978", { selector: "dd" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Texto consolidado en el BOE/ })).toHaveAttribute("href", "https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229");
  });

  it("abre el primer artículo y permite cambiar a uno reformado con su redacción anterior", async () => {
    renderLeg("BOE-A-1978-31229");
    expect(await screen.findByText(/España se constituye en un Estado social y democrático de Derecho/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Ir a"), "a135");
    expect(await screen.findByText(/desde el 27 de septiembre de 2011 \(introducida por BOE-A-2011-15210\)/)).toBeInTheDocument();
    expect(screen.getByText("Ver la redacción anterior")).toBeInTheDocument();
  });

  it("lista las normas posteriores que la modifican, enlazadas", async () => {
    renderLeg("BOE-A-1978-31229");
    expect(await screen.findByText(/Normas posteriores que la afectan \(7\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "(BOE-A-2026-10881)" })).toHaveAttribute("href", "/legislacion?id=BOE-A-2026-10881");
  });

  it("una norma derogada se muestra como derogada (nunca como vigente)", async () => {
    const meta = JSON.parse(fixture("boe-metadatos-constitucion.json"));
    meta.data[0].estatus_derogacion = "S";
    renderLeg("BOE-A-1978-31229", boeFetch({ "/metadatos": () => new Response(JSON.stringify(meta), { headers: { "content-type": "application/json" } }) }));
    expect(await screen.findByText("Derogada")).toBeInTheDocument();
    expect(screen.queryByText("Vigente")).not.toBeInTheDocument();
  });

  it("un identificador mal formado no llega al BOE", () => {
    const fetchImpl = boeFetch();
    renderLeg("../../etc", fetchImpl);
    expect(screen.getByRole("alert")).toHaveTextContent(/no es válido/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("incluye el aviso de carácter informativo", () => {
    renderLeg();
    expect(screen.getByText(/no sustituye al asesoramiento jurídico/)).toBeInTheDocument();
    expect(screen.getByText(/solo la edición oficial del Boletín Oficial del Estado tiene validez jurídica/)).toBeInTheDocument();
  });
});

describe("búsqueda", () => {
  it("exige al menos una palabra y muestra los resultados enlazados", async () => {
    renderLeg();
    await userEvent.click(screen.getByRole("button", { name: /Buscar en el BOE/ }));
    expect(screen.getByRole("alert")).toHaveTextContent(/al menos una palabra/);
    await userEvent.type(screen.getByLabelText("Palabras del título"), "agua");
    await userEvent.click(screen.getByRole("button", { name: /Buscar en el BOE/ }));
    expect(await screen.findByText(/2 resultados/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Orden TED\/1191\/2024/ })).toHaveAttribute("href", "/legislacion?id=BOE-A-2024-22444");
  });

  it("si el BOE falla, lo explica y permite reintentar", async () => {
    renderLeg(undefined, vi.fn(async () => new Response("caído", { status: 503 })));
    await userEvent.type(screen.getByLabelText("Palabras del título"), "agua");
    await userEvent.click(screen.getByRole("button", { name: /Buscar en el BOE/ }));
    expect(await screen.findByText(/error temporal/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reintentar/ })).toBeInTheDocument();
  });
});

describe("accesibilidad", () => {
  it.each([["búsqueda", undefined], ["ficha", "BOE-A-1978-31229"]])("la pantalla de %s no tiene infracciones detectables", async (_, id) => {
    const { container } = renderLeg(id);
    if (id) await screen.findByText(/España se constituye/);
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

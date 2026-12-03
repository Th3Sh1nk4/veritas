import { BoeClient, MEDIA_DIRECTORY } from "@veritas/source-connectors";
import { render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, createSourceClients, findLatestSummary, longDate, NewsScreen, PreferencesProvider, SourcesProvider, todayInMadrid } from "./index";

/** Sumario REAL del BOE (27-11-2026) y respuesta REAL de un domingo (404 en XML). Ver packages/source-connectors/test/fixtures. */
const fixture = (name: string) => readFileSync(join(process.cwd(), "../source-connectors/test/fixtures", name), "utf8");
const boeDay = () => new Response(fixture("boe-sumario-20261127.json"), { headers: { "content-type": "application/json" } });
const boeMissing = () => new Response(fixture("boe-sumario-20261129.json"), { status: 404, headers: { "content-type": "application/xml" } });

/**
 * BOE: real. INE y Eurostat: respuestas SIMULADAS con su formato real; valores inventados para
 * comprobar la pantalla, no son datos oficiales.
 */
function simulatedFetch({ ineFails = false } = {}) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("/boe/sumario/")) return url.endsWith("20261127") ? boeDay() : boeMissing();
    if (url.includes("servicios.ine.es")) {
      if (ineFails) return new Response("", { status: 503 });
      const data = [2025, 2026].flatMap((y) => [0, 3, 6, 9].map((m, i) => ({ Fecha: Date.UTC(y, m, 1), FK_TipoDato: 1, FK_Periodo: 19 + i, Anyo: y, Valor: 9.8, Secreto: false })));
      return new Response(JSON.stringify({ COD: "X", Nombre: "Simulada", Data: data }), { headers: { "content-type": "application/json" } });
    }
    if (url.includes("ec.europa.eu")) {
      const body = {
        label: "Simulada",
        updated: "2026-11-12T23:00:00+0100",
        id: ["geo", "time"],
        size: [1, 2],
        dimension: { geo: { category: { index: { ES: 0 } } }, time: { category: { index: { "2025-Q1": 0, "2026-Q1": 1 } } } },
        value: { "0": 100, "1": 101 },
      };
      return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
    }
    throw new Error(`URL no prevista: ${url}`);
  });
}

/** Sin pasar clientes a la pantalla: comprueba también que se usan los del proveedor de fuentes. */
function renderNews(fetchImpl = simulatedFetch()) {
  const opts = { fetchImpl: fetchImpl as never, retries: 0 };
  const sources = createSourceClients({ boe: opts, ine: opts, eurostat: opts, "datos-gob-es": opts });
  return render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <SourcesProvider value={sources}>
          <NewsScreen />
        </SourcesProvider>
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("fechas de Actualidad", () => {
  it("fecha larga en español con solo la primera letra en mayúscula", () => {
    expect(longDate("2026-12-03")).toBe("Jueves, 3 de diciembre de 2026");
  });

  it("el día del BOE es el de Madrid, no el de UTC", () => {
    expect(todayInMadrid(new Date("2026-12-02T23:30:00Z"))).toBe("2026-12-03");
    expect(todayInMadrid(new Date("2026-12-03T10:00:00Z"))).toBe("2026-12-03");
  });
});

describe("findLatestSummary", () => {
  it("si un día no hay BOE, busca el anterior más cercano", async () => {
    const fetchImpl = simulatedFetch();
    const r = await findLatestSummary(new BoeClient({ fetchImpl: fetchImpl as never, retries: 0 }), "2026-11-29");
    expect(r?.date).toBe("2026-11-27");
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("hacia delante, también salta los días sin BOE", async () => {
    const r = await findLatestSummary(new BoeClient({ fetchImpl: simulatedFetch() as never, retries: 0 }), "2026-11-25", 1);
    expect(r?.date).toBe("2026-11-27");
  });

  it("no oculta un fallo de la fuente que no sea «no hay BOE ese día»", async () => {
    const fetchImpl = vi.fn(async () => new Response("", { status: 500 }));
    await expect(findLatestSummary(new BoeClient({ fetchImpl: fetchImpl as never, retries: 0 }), "2026-11-27")).rejects.toMatchObject({ kind: "http" });
  });
});

describe("pantalla Actualidad", () => {
  beforeEach(() => {
    // Solo se simula la fecha (domingo 29-11-2026); los temporizadores siguen siendo reales.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-29T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("muestra el último BOE publicado, los datos oficiales y el directorio de medios", async () => {
    renderNews();
    expect(await screen.findByText("Viernes, 27 de noviembre de 2026")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Boletín Oficial del Estado" })).toBeInTheDocument();

    expect(await screen.findByText("Tasa de paro")).toBeInTheDocument();
    expect(screen.getAllByText(/9,8\s%/).length).toBeGreaterThan(0);
    expect(screen.getByText("Deuda pública")).toBeInTheDocument();
  });

  it("los medios enlazan solo a la portada revisada de cada uno y se abren aparte", () => {
    renderNews();
    const section = screen.getByRole("heading", { name: "Medios de comunicación" }).closest("div")!;
    const links = within(section).getAllByRole("link");
    expect(links).toHaveLength(MEDIA_DIRECTORY.length);
    expect(links.map((a) => a.getAttribute("href"))).toEqual(MEDIA_DIRECTORY.map((m) => m.url));
    for (const a of links) {
      expect(new URL(a.getAttribute("href")!).search).toBe("");
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
    }
  });

  it("si el INE falla lo dice en cada indicador y el resto sigue funcionando", async () => {
    renderNews(simulatedFetch({ ineFails: true }));
    expect(await screen.findByText("Deuda pública")).toBeInTheDocument();
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText("Viernes, 27 de noviembre de 2026")).toBeInTheDocument();
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderNews();
    await screen.findByText("Tasa de paro");
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

/**
 * Pruebas contra las APIs REALES. No se ejecutan por defecto (dependen de la red y de las fuentes).
 * Ejecutar con: pnpm --filter @veritas/source-connectors test:live
 */
import { describe, expect, it } from "vitest";
import { BoeClient, DatosGobClient, EurostatClient, IneClient } from "../src/index";

const live = process.env.VERITAS_LIVE === "1";

describe.skipIf(!live)("fuentes oficiales en vivo", () => {
  it("BOE: metadatos de la Constitución", async () => {
    const n = await new BoeClient().getNorm("BOE-A-1978-31229");
    expect(n.title).toBe("Constitución Española.");
    expect(n.status).toBe("in_force");
  });

  it("BOE: búsqueda en legislación consolidada", async () => {
    const norms = await new BoeClient().searchConsolidated({ title: "vivienda", limit: 5 });
    expect(norms.length).toBeGreaterThan(0);
    for (const n of norms) expect(n.title.toLowerCase()).toContain("vivienda");
  });

  it("BOE: sumario de un día laborable reciente", async () => {
    // Busca hacia atrás el último día con BOE (los domingos no se publica).
    const boe = new BoeClient();
    let found = null;
    for (let back = 1; back <= 7 && !found; back++) {
      const d = new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
      found = await boe.getDailySummary(d).catch((e: { kind?: string }) => {
        if (e.kind === "not_found") return null;
        throw e;
      });
    }
    expect(found?.items.length).toBeGreaterThan(0);
  });

  it("INE: últimos datos de una serie del IPC", async () => {
    const s = await new IneClient().getSeriesData("IPC251856", { last: 2 });
    expect(s.points).toHaveLength(2);
    expect(typeof s.points[0]!.value).toBe("number");
  });

  it("Eurostat: inflación armonizada de España", async () => {
    const d = await new EurostatClient().getDataset("prc_hicp_manr", { geo: "ES", coicop: "CP00" }, { last: 2 });
    expect(d.observations.length).toBeGreaterThan(0);
  });

  it("datos.gob.es: búsqueda en el catálogo", async () => {
    const p = await new DatosGobClient().searchByTitle("paro", { pageSize: 3 });
    expect(p.items.length).toBeGreaterThan(0);
  });
});

describe.skipIf(!live)("indicadores del explorador en vivo", () => {
  it("todos los indicadores devuelven datos recientes", async () => {
    const { INDICATORS, loadEuReference, loadIndicator } = await import("../src/index");
    for (const ind of INDICATORS) {
      const d = await loadIndicator(ind);
      expect(d.points.length, ind.id).toBeGreaterThan(5);
      const lastYear = Number(d.points.at(-1)!.date.slice(0, 4));
      // El gasto por funciones (COFOG) se publica con un año más de retraso que el resto.
      const minYear = ind.source === "eurostat" && ind.dataset === "gov_10a_exp" ? 2024 : 2025;
      expect(lastYear, `${ind.id}: último dato ${d.points.at(-1)!.label}`).toBeGreaterThanOrEqual(minYear);
      if (ind.source === "eurostat" && ind.euComparison) {
        const eu = await loadEuReference(ind, d.points.at(-1)!.date);
        expect(eu?.label, `${ind.id}: UE`).toBe(d.points.at(-1)!.label);
      }
    }
  }, 120_000);
});

describe.skipIf(!live)("BOE: texto consolidado en vivo", () => {
  it("índice, un artículo y análisis de la Constitución", async () => {
    const { BoeTextClient } = await import("../src/index");
    const boe = new BoeTextClient();
    const index = await boe.getIndex("BOE-A-1978-31229");
    expect(index.find((b) => b.id === "a14")?.title).toBe("Artículo 14");
    const a14 = await boe.getBlock("BOE-A-1978-31229", "a14");
    expect(
      a14.versions
        .at(-1)!
        .paragraphs.map((p) => p.text)
        .join(" "),
    ).toMatch(/Los españoles son iguales ante la ley/);
    expect((await boe.getAnalysis("BOE-A-1978-31229")).later.length).toBeGreaterThan(0);
  });
});

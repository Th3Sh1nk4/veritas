import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  bneCatalogUrl,
  openLibraryPageUrl,
  openLibrarySearchUrl,
  parseOpenLibrarySearch,
  pickWork,
  BoeClient,
  compactDateTimeToIso,
  DatosGobClient,
  decodeJsonStat,
  EurostatClient,
  IneClient,
  ineTimestampToDate,
  searchTerms,
  SOURCE_TERMS,
  SourceError,
} from "../src/index";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

/** fetch simulado que sirve respuestas reales capturadas, según la URL pedida. */
function serve(routes: [RegExp, { file?: string; body?: string; status?: number; type?: string }][]) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    const route = routes.find(([re]) => re.test(url));
    if (!route) throw new Error(`Ruta no prevista en la prueba: ${url}`);
    const r = route[1];
    return new Response(r.file ? fixture(r.file) : (r.body ?? ""), {
      status: r.status ?? 200,
      headers: { "content-type": r.type ?? "application/json" },
    });
  });
}

const fast = { retries: 1, backoffMs: 1 };

describe("BOE", () => {
  it("lee el sumario diario real con sus secciones y disposiciones", async () => {
    const boe = new BoeClient({ ...fast, fetchImpl: serve([[/sumario\/20261127$/, { file: "boe-sumario-20261127.json" }]]) as never });
    const s = await boe.getDailySummary("2026-11-27");
    expect(s.date).toBe("2026-11-27");
    expect(s.editions[0]?.id).toBe("BOE-S-2026-295");
    expect(s.items.length).toBeGreaterThan(50);
    expect(s.items[0]).toMatchObject({
      id: "BOE-A-2026-24906",
      section: "I. Disposiciones generales",
      urlHtml: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-24906",
    });
    expect(s.items[0]!.title).toMatch(/^Real Decreto 1034\/2026/);
  });

  it("un día sin BOE devuelve «no encontrado» (aunque el BOE responda en XML)", async () => {
    const boe = new BoeClient({ ...fast, fetchImpl: serve([[/sumario\/20261129$/, { file: "boe-sumario-20261129.json", status: 404, type: "application/xml" }]]) as never });
    await expect(boe.getDailySummary("2026-11-29")).rejects.toMatchObject({ kind: "not_found" });
  });

  it("lee los metadatos de la Constitución y deduce que está vigente", async () => {
    const boe = new BoeClient({ ...fast, fetchImpl: serve([[/BOE-A-1978-31229\/metadatos$/, { file: "boe-metadatos-constitucion.json" }]]) as never });
    const n = await boe.getNorm("BOE-A-1978-31229");
    expect(n).toMatchObject({
      id: "BOE-A-1978-31229",
      title: "Constitución Española.",
      rank: "Constitución",
      publicationDate: "1978-12-29",
      status: "in_force",
      consolidatedUrl: "https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229",
    });
  });

  it("en un listado sin indicadores de derogación, la situación queda «desconocida» (no se supone vigente)", async () => {
    const boe = new BoeClient({ ...fast, fetchImpl: serve([[/legislacion-consolidada\?/, { file: "boe-consolidada-lista.json" }]]) as never });
    const [first] = await boe.searchConsolidated({ title: "agua" });
    expect(first?.status).toBe("unknown");
    expect(first?.updatedAt).toBe("2026-12-01T12:45:26Z");
  });

  it("construye la consulta con la sintaxis documentada y neutraliza operadores", async () => {
    const fetchImpl = serve([[/legislacion-consolidada\?/, { file: "boe-consolidada-query.json" }]]);
    await new BoeClient({ ...fast, fetchImpl: fetchImpl as never }).searchConsolidated({
      title: 'ley "vivienda") or (titulo:*',
      onlyCurrent: true,
      publishedFrom: "2023-01-01",
    });
    const url = new URL(String(fetchImpl.mock.calls[0]![0]));
    const query = JSON.parse(url.searchParams.get("query")!);
    expect(query.query.query_string.query).toBe("titulo:ley and titulo:vivienda and titulo:titulo and vigencia_agotada:N");
    expect(query.query.range).toEqual({ fecha_publicacion: { gte: "20230101" } });
    expect(query.sort).toEqual([{ fecha_publicacion: "desc" }]);
  });

  it("rechaza identificadores mal formados sin llamar al BOE", async () => {
    const fetchImpl = vi.fn();
    await expect(new BoeClient({ fetchImpl } as never).getNorm("../../etc")).rejects.toMatchObject({ kind: "invalid_input" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("las palabras reservadas y vacías no llegan a la consulta", () => {
    expect(searchTerms("La Ley de Vivienda AND OR not")).toEqual(["ley", "vivienda"]);
  });
});

describe("INE", () => {
  it("lee los datos reales de una serie y convierte las fechas a la zona de Madrid", async () => {
    const ine = new IneClient({ ...fast, fetchImpl: serve([[/DATOS_SERIE\/IPC251856\?nult=3$/, { file: "ine-datos-serie-ipc251856.json", type: "application/json;charset=UTF-8" }]]) as never });
    const s = await ine.getSeriesData("IPC251856", { last: 3 });
    expect(s.name).toBe("Nacional. Índice general. Variación anual.");
    expect(s.points.map((p) => [p.date, p.value])).toEqual([
      ["2025-10-01", 3.1],
      ["2025-11-01", 3.0],
      ["2025-12-01", 2.9],
    ]);
  });

  it("las fechas del INE son medianoche de Madrid (también en horario de verano)", () => {
    expect(ineTimestampToDate(1759269600000)).toBe("2025-10-01"); // 30-09 22:00 UTC
    expect(ineTimestampToDate(1764543600000)).toBe("2025-12-01"); // 30-11 23:00 UTC
  });

  it("lee los metadatos legibles de la serie", async () => {
    const ine = new IneClient({ ...fast, fetchImpl: serve([[/SERIE\/IPC251856\?tip=A$/, { file: "ine-serie-ipc251856.json" }]]) as never });
    expect(await ine.getSeries("IPC251856")).toMatchObject({
      operation: "Índice de Precios de Consumo (IPC)",
      periodicity: "Mensual",
      unit: "Tasas",
      scale: null,
      decimals: 1,
    });
  });

  it("una serie inexistente (500 con HTML) se informa como «no encontrada»", async () => {
    const ine = new IneClient({ ...fast, fetchImpl: serve([[/NOEXISTE999/, { file: "ine-serie-noexiste.json", status: 500, type: "text/html" }]]) as never });
    await expect(ine.getSeriesData("NOEXISTE999", { last: 1 })).rejects.toMatchObject({ kind: "not_found" });
  });

  it("construye el intervalo de fechas con la sintaxis documentada", async () => {
    const fetchImpl = serve([[/DATOS_SERIE/, { file: "ine-datos-serie-ipc251856.json" }]]);
    await new IneClient({ ...fast, fetchImpl: fetchImpl as never }).getSeriesData("IPC251856", { from: "2024-01-01" });
    expect(decodeURIComponent(String(fetchImpl.mock.calls[0]![0]))).toMatch(/\?date=20240101:$/);
  });

  it("rechaza códigos con caracteres peligrosos", async () => {
    await expect(new IneClient().getSeriesData("IPC/../x")).rejects.toMatchObject({ kind: "invalid_input" });
  });
});

describe("Eurostat", () => {
  it("decodifica el cubo JSON-stat real", async () => {
    const eu = new EurostatClient({ ...fast, fetchImpl: serve([[/prc_hicp_manr\?/, { file: "eurostat-hicp-es.json" }]]) as never });
    const d = await eu.getDataset("prc_hicp_manr", { geo: "ES", coicop: "CP00" }, { last: 3 });
    expect(d.label).toMatch(/^HICP - monthly data \(annual rate of change\)/);
    expect(d.observations).toEqual([
      { key: { freq: "M", unit: "RCH_A", coicop: "CP00", geo: "ES", time: "2025-10" }, value: 3.2, status: null },
      { key: { freq: "M", unit: "RCH_A", coicop: "CP00", geo: "ES", time: "2025-11" }, value: 3.2, status: null },
      { key: { freq: "M", unit: "RCH_A", coicop: "CP00", geo: "ES", time: "2025-12" }, value: 3, status: null },
    ]);
  });

  it("decodifica cubos de varias dimensiones con huecos y estados", () => {
    const { observations } = decodeJsonStat({
      label: "x",
      id: ["geo", "time"],
      size: [2, 2],
      dimension: {
        geo: { category: { index: { ES: 0, FR: 1 } } },
        time: { category: { index: { "2024": 0, "2025": 1 } } },
      },
      value: { "0": 1, "1": 2, "3": 4 },
      status: { "1": "p" },
    });
    expect(observations).toEqual([
      { key: { geo: "ES", time: "2024" }, value: 1, status: null },
      { key: { geo: "ES", time: "2025" }, value: 2, status: "p" },
      { key: { geo: "FR", time: "2025" }, value: 4, status: null },
    ]);
  });

  it("un conjunto inexistente se informa como «no encontrado»", async () => {
    const eu = new EurostatClient({ ...fast, fetchImpl: serve([[/noexiste_xyz/, { file: "eurostat-noexiste.json", status: 404 }]]) as never });
    await expect(eu.getDataset("noexiste_xyz")).rejects.toMatchObject({ kind: "not_found" });
  });

  it("una respuesta asíncrona (413) se informa como «pendiente»", async () => {
    const body = JSON.stringify({ warning: { status: 413, label: "ASYNCHRONOUS_RESPONSE. Your request will be treated asynchronously." } });
    const eu = new EurostatClient({ ...fast, fetchImpl: serve([[/./, { body }]]) as never });
    await expect(eu.getDataset("nama_10_gdp")).rejects.toMatchObject({ kind: "pending" });
  });

  it("rechaza filtros con caracteres no permitidos", async () => {
    await expect(new EurostatClient().getDataset("prc_hicp_manr", { geo: "ES&x=1" })).rejects.toMatchObject({ kind: "invalid_input" });
  });
});

describe("datos.gob.es", () => {
  it("lee el catálogo real con la licencia de cada conjunto de datos", async () => {
    const dg = new DatosGobClient({ ...fast, fetchImpl: serve([[/dataset\/title\/empleo\?_pageSize=2&_page=0$/, { file: "datosgob-titulo-empleo.json" }]]) as never });
    const page = await dg.searchByTitle("empleo", { pageSize: 2 });
    expect(page.items).toHaveLength(2);
    expect(page.hasNext).toBe(true);
    expect(page.items[0]).toMatchObject({
      title: "Ofertas de empleo público y convocatorias del Ayuntamiento",
      licence: "http://creativecommons.org/licenses/by/4.0/",
      themes: ["economia", "empleo", "sector-publico"],
    });
    expect(page.items[0]!.distributions.map((d) => d.format)).toEqual(["XLSX", "CSV"]);
  });
});

describe("robustez común", () => {
  it("reintenta ante un error temporal y acaba devolviendo los datos", async () => {
    let calls = 0;
    const fetchImpl = vi.fn(async () => {
      calls++;
      return calls === 1
        ? new Response("caído", { status: 503 })
        : new Response(fixture("ine-serie-ipc251856.json"), { headers: { "content-type": "application/json" } });
    });
    const meta = await new IneClient({ ...fast, fetchImpl: fetchImpl as never }).getSeries("IPC251856");
    expect(meta.code).toBe("IPC251856");
    expect(calls).toBe(2);
  });

  it("si la fuente no responde, el error lo dice claramente", async () => {
    const fetchImpl = vi.fn(async () => {
      throw Object.assign(new Error("t"), { name: "TimeoutError" });
    });
    const err = await new BoeClient({ ...fast, fetchImpl: fetchImpl as never }).getNorm("BOE-A-1978-31229").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SourceError);
    expect(err).toMatchObject({ kind: "timeout", message: "el BOE no ha respondido a tiempo." });
  });

  it("si la fuente cambia de formato, se detecta en vez de mostrar datos erróneos", async () => {
    const fetchImpl = serve([[/./, { body: JSON.stringify({ COD: "X", Datos: [] }) }]]);
    await expect(new IneClient({ ...fast, fetchImpl: fetchImpl as never }).getSeriesData("IPC251856")).rejects.toMatchObject({ kind: "format" });
  });

  it("cada fuente tiene su atribución y condiciones documentadas", () => {
    for (const t of Object.values(SOURCE_TERMS)) {
      expect(t.attribution.length).toBeGreaterThan(10);
      expect(t.termsUrl).toMatch(/^https:\/\//);
    }
    expect(compactDateTimeToIso("bad")).toBeNull();
  });
});

describe("datos.gob.es: variaciones reales del catálogo", () => {
  it("acepta formatos como objeto y conjuntos sin licencia (sin inventarla)", async () => {
    const dg = new DatosGobClient({ ...fast, fetchImpl: serve([[/title\/paro/, { file: "datosgob-titulo-paro.json" }]]) as never });
    const page = await dg.searchByTitle("paro", { pageSize: 3 });
    expect(page.items).toHaveLength(3);
    expect(page.items.every((i) => i.licence === null)).toBe(true);
    expect(page.items[2]!.distributions[0]!.format).toBe("application/xml");
  });
});

describe("datos.gob.es: enlaces como lista y elementos inválidos", () => {
  it("lee los 50 conjuntos de una página real con enlaces en forma de lista", async () => {
    const dg = new DatosGobClient({ ...fast, fetchImpl: serve([[/title\/poblacion/, { file: "datosgob-titulo-poblacion-p1.json" }]]) as never });
    const page = await dg.searchByTitle("poblacion", { pageSize: 50, page: 1 });
    expect(page.items.length + page.skipped).toBe(50);
    expect(page.skipped).toBe(0);
    expect(page.items.every((i) => i.distributions.every((d) => d.url.startsWith("http")))).toBe(true);
  });

  it("un conjunto con formato imposible se omite y se cuenta, sin romper la página", async () => {
    const body = JSON.stringify({ result: { items: [{ _about: "https://x", title: "Válido" }, { title: 42 }] } });
    const dg = new DatosGobClient({ ...fast, fetchImpl: serve([[/./, { body }]]) as never });
    const page = await dg.searchByTitle("algo");
    expect(page.items.map((i) => i.title)).toEqual(["Válido"]);
    expect(page.skipped).toBe(1);
  });
});

describe("catálogo de indicadores", () => {
  it("etiqueta los periodos en español", async () => {
    const { periodLabel, eurostatTimeToDate } = await import("../src/index");
    expect(periodLabel("2026-10-01", "monthly")).toBe("oct 2026");
    expect(periodLabel("2026-07-01", "quarterly")).toBe("T3 2026");
    expect(periodLabel("2025-01-01", "annual")).toBe("2025");
    expect(eurostatTimeToDate("2026-Q2")).toBe("2026-04-01");
    expect(eurostatTimeToDate("2026-09")).toBe("2026-09-01");
    expect(eurostatTimeToDate("2025")).toBe("2025-01-01");
    expect(eurostatTimeToDate("raro")).toBeNull();
  });

  it("marca como provisional un dato de avance del INE y descarta huecos", async () => {
    const { INDICATORS, loadIndicator } = await import("../src/index");
    const body = JSON.stringify({
      COD: "IPC290750",
      Nombre: "x",
      Data: [
        { Fecha: Date.UTC(2026, 9, 1), FK_TipoDato: 1, Anyo: 2026, Valor: 4.9 },
        { Fecha: Date.UTC(2026, 10, 1), FK_TipoDato: 3, Anyo: 2026, Valor: 4.1 },
        { Fecha: Date.UTC(2026, 11, 1), FK_TipoDato: 1, Anyo: 2026, Valor: null },
      ],
    });
    const ine = new IneClient({ ...fast, fetchImpl: serve([[/IPC290750/, { body }]]) as never });
    const d = await loadIndicator(INDICATORS.find((i) => i.id === "inflacion")!, { ine });
    expect(d.points.map((p) => [p.value, p.provisional])).toEqual([
      [4.9, false],
      [4.1, true],
    ]);
  });

  it("los indicadores de Eurostat se ordenan por fecha y conservan la fecha de actualización", async () => {
    const { INDICATORS, loadIndicator } = await import("../src/index");
    const eurostat = new EurostatClient({ ...fast, fetchImpl: serve([[/./, { file: "eurostat-hicp-es.json" }]]) as never });
    const ind = { ...INDICATORS.find((i) => i.id === "deuda")!, frequency: "monthly" as const };
    const d = await loadIndicator(ind, { eurostat });
    expect(d.points.map((p) => p.label)).toEqual(["oct 2025", "nov 2025", "dic 2025"]);
    expect(d.sourceUpdated).toBe("2026-02-06T23:00:00+0100");
  });

  it("todos los indicadores tienen fuente, unidad, notas y enlace oficial", async () => {
    const { INDICATORS } = await import("../src/index");
    const ids = new Set<string>();
    for (const i of INDICATORS) {
      expect(ids.has(i.id)).toBe(false);
      ids.add(i.id);
      expect(i.unit.length).toBeGreaterThan(0);
      expect(i.notes.length).toBeGreaterThan(0);
      expect(i.officialUrl).toMatch(/^https:\/\/(www\.ine\.es|ec\.europa\.eu)\//);
    }
  });
});

describe("INE: datos anteriores a 1970 sin fecha", () => {
  it("reconstruye la fecha a partir del año y el periodo", async () => {
    const { inePeriodToDate } = await import("../src/index");
    expect(inePeriodToDate(1962, 1)).toBe("1962-01-01");
    expect(inePeriodToDate(1999, 21)).toBe("1999-07-01");
    expect(inePeriodToDate(1999, 28)).toBeNull();
    const body = JSON.stringify({ COD: "IPC290750", Nombre: "x", Data: [{ FK_TipoDato: 1, FK_Periodo: 1, Anyo: 1962, Valor: 0.4, Secreto: false }] });
    const ine = new IneClient({ ...fast, fetchImpl: serve([[/./, { body }]]) as never });
    expect((await ine.getSeriesData("IPC290750")).points[0]).toMatchObject({ date: "1962-01-01", value: 0.4 });
  });
});

describe("BOE: texto consolidado", () => {
  it("lee el índice real de la Constitución", async () => {
    const { BoeTextClient } = await import("../src/index");
    const boe = new BoeTextClient({ ...fast, fetchImpl: serve([[/texto\/indice$/, { file: "boe-indice-constitucion.xml", type: "application/xml" }]]) as never });
    const index = await boe.getIndex("BOE-A-1978-31229");
    expect(index).toHaveLength(210);
    expect(index[2]).toEqual({ id: "a1", title: "Artículo 1", updatedAt: "1978-12-29" });
  });

  it("lee el artículo 1 con sus párrafos", async () => {
    const { parseBoeBlock } = await import("../src/index");
    const b = parseBoeBlock(fixture("boe-bloque-constitucion-a1.xml"));
    expect(b).toMatchObject({ id: "a1", type: "precepto", title: "Artículo 1" });
    expect(b.versions).toHaveLength(1);
    expect(b.versions[0]!.paragraphs.map((p) => p.kind)).toEqual(["articulo", "parrafo", "parrafo", "parrafo"]);
    expect(b.versions[0]!.paragraphs[1]!.text).toMatch(/^1\. España se constituye en un Estado social y democrático de Derecho/);
  });

  it("conserva las versiones históricas de un artículo reformado (art. 135)", async () => {
    const { parseBoeBlock } = await import("../src/index");
    const b = parseBoeBlock(fixture("boe-bloque-constitucion-a135.xml"));
    expect(b.versions.map((v) => [v.normId, v.effectiveDate])).toEqual([
      ["BOE-A-1978-31229", "1978-12-29"],
      ["BOE-A-2011-15210", "2011-09-27"],
    ]);
    expect(b.versions[1]!.paragraphs.some((p) => p.kind.startsWith("nota_pie"))).toBe(true);
  });

  it("lee las normas que modifican y las que deroga", async () => {
    const { parseBoeAnalysis } = await import("../src/index");
    const a = parseBoeAnalysis(fixture("boe-analisis-constitucion.xml"));
    expect(a.subjects).toEqual(["Constitución Española"]);
    expect(a.later[0]).toEqual({ normId: "BOE-A-2026-10881", relation: "SE MODIFICA", text: "el art. 69.3, por Reforma de 19 de mayo de 2026" });
    expect(a.earlier.some((r) => r.relation === "DEROGA" && /Fuero de los Españoles/.test(r.text))).toBe(true);
  });

  it("rechaza bloques con caracteres no permitidos y detecta respuestas que no son XML", async () => {
    const { BoeTextClient } = await import("../src/index");
    await expect(new BoeTextClient().getBlock("BOE-A-1978-31229", "../x")).rejects.toMatchObject({ kind: "invalid_input" });
    const boe = new BoeTextClient({ ...fast, fetchImpl: serve([[/./, { body: "{}", type: "application/json" }]]) as never });
    await expect(boe.getIndex("BOE-A-1978-31229")).rejects.toMatchObject({ kind: "format" });
  });
});

describe("directorio de medios", () => {
  it("está en orden alfabético, sin duplicados y con enlaces https a la portada", async () => {
    const { MEDIA_DIRECTORY } = await import("../src/index");
    const names = MEDIA_DIRECTORY.map((m) => m.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })));
    expect(new Set(names).size).toBe(names.length);
    for (const m of MEDIA_DIRECTORY) {
      const u = new URL(m.url);
      expect(u.protocol).toBe("https:");
      // Portada o sección de noticias, nunca una noticia concreta.
      expect(u.pathname === "/" || /^\/noticias\/?$/.test(u.pathname)).toBe(true);
    }
  });
});

describe("intermediario de la web", () => {
  it("reescribe las URL oficiales conservando ruta y parámetros", async () => {
    const { viaProxy } = await import("../src/index");
    expect(viaProxy("https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/EPA423474?nult=3", "/api/fuentes/ine")).toBe(
      "/api/fuentes/ine/wstempus/js/ES/DATOS_SERIE/EPA423474?nult=3",
    );
    expect(viaProxy("https://www.boe.es/x", undefined)).toBe("https://www.boe.es/x");
  });

  it("los conectores envían sus peticiones al intermediario si se indica", async () => {
    const fetchImpl = serve([[/^\/api\/fuentes\/ine\/wstempus\/js\/ES\/SERIE\/IPC251856\?tip=A$/, { file: "ine-serie-ipc251856.json" }]]);
    await new IneClient({ ...fast, fetchImpl: fetchImpl as never, proxyPrefix: "/api/fuentes/ine" }).getSeries("IPC251856");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["ine", "/wstempus/js/ES/DATOS_SERIE/EPA423474", true],
    ["ine", "/wstempus/js/ES/OPERACIONES_DISPONIBLES", false],
    ["boe", "/datosabiertos/api/boe/sumario/20261203", true],
    ["boe", "/datosabiertos/api/legislacion-consolidada/id/BOE-A-1978-31229/texto/bloque/a14", true],
    ["boe", "/buscar/doc.php", false],
    ["eurostat", "/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_manr", true],
    ["datos-gob-es", "/apidata/catalog/dataset/title/paro", true],
    ["ine", "/wstempus/js/ES/SERIE/../../../etc", false],
    ["otro", "/cualquier/cosa", false],
  ])("lista cerrada: %s %s → %s", async (source, path, allowed) => {
    const { resolveProxyTarget } = await import("../src/index");
    expect(resolveProxyTarget(source, path, "") !== null).toBe(allowed);
  });
});

describe("Open Library", () => {
  // Respuesta REAL de la búsqueda (ver fixtures/README.md).
  const body = fixture("openlibrary-search-on-liberty.json");

  it("interpreta la búsqueda y elige la obra principal del autor", () => {
    const works = parseOpenLibrarySearch(body);
    expect(works.length).toBeGreaterThan(0);
    const w = pickWork(works, "mill")!;
    expect(w.workId).toBe("OL1068091W");
    expect(w.title).toBe("On Liberty");
    expect(w.authors).toContain("John Stuart Mill");
    expect(w.hasSpanishEdition).toBe(true);
    expect(w.url).toBe("https://openlibrary.org/works/OL1068091W");
  });

  it("ignora resultados con formato inesperado sin romperse", () => {
    const works = parseOpenLibrarySearch(JSON.stringify({ numFound: 2, docs: [{ key: "/authors/OL1A", title: "x" }, { title: "sin clave" }] }));
    expect(works).toEqual([]);
    expect(() => parseOpenLibrarySearch("{}")).toThrow();
  });

  it("construye enlaces de búsqueda sin inyectar parámetros", () => {
    const api = new URL(openLibrarySearchUrl("On Liberty & more", "Mill"));
    expect(api.origin + api.pathname).toBe("https://openlibrary.org/search.json");
    expect(api.searchParams.get("title")).toBe("On Liberty & more");
    expect(api.searchParams.get("author")).toBe("Mill");
    expect(bneCatalogUrl("Sobre la libertad Mill")).toBe(
      "https://catalogo.bne.es/discovery/search?query=any,contains,Sobre%20la%20libertad%20Mill&vid=34BNE_INST:CATALOGO",
    );
    expect(new URL(openLibraryPageUrl("1984", "Orwell")).pathname).toBe("/search");
  });
});

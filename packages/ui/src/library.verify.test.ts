/**
 * Comprobación de la Biblioteca contra Open Library (consultas REALES).
 * Solo se ejecuta con VERITAS_LIVE=1. Respeta el límite de Open Library: 1 petición por segundo.
 * Open Library sirve para comprobar que cada obra existe en un catálogo abierto; el año se
 * contrasta con Wikidata, porque el «primer año» de Open Library falla a menudo en los clásicos.
 *
 *   VERITAS_LIVE=1 npx vitest run src/library.verify.test.ts
 */
import { openLibrarySearchUrl, parseOpenLibrarySearch, pickWork, USER_AGENT, type OpenLibraryWork } from "@veritas/source-connectors";
import { describe, expect, it } from "vitest";
import { LIBRARY } from "./content/library";

const live = process.env.VERITAS_LIVE === "1";

describe.skipIf(!live)("Biblioteca frente a Open Library (en directo)", () => {
  it("cada libro se encuentra en el catálogo", { timeout: LIBRARY.length * 4000 + 10_000 }, async () => {
    const found: Record<string, OpenLibraryWork> = {};
    const problems: string[] = [];
    for (const b of LIBRARY) {
      const res = await fetch(openLibrarySearchUrl(b.searchTitle, b.authorKey), { headers: { "user-agent": USER_AGENT, accept: "application/json" } });
      if (res.ok) {
        const w = pickWork(parseOpenLibrarySearch(await res.text()), b.authorKey);
        if (w) found[b.id] = w;
        else problems.push(`${b.id}: sin resultados`);
        // Open Library falla a menudo en el año de los clásicos: se informa, no se usa como referencia.
        if (w && w.firstPublishYear !== b.year) problems.push(`${b.id}: año ${b.year} en VERITAS, ${w.firstPublishYear} en Open Library (${w.url})`);
      } else problems.push(`${b.id}: HTTP ${res.status}`);
      await new Promise((r) => setTimeout(r, 1100));
    }
    console.log(problems.join("\n") || "Sin discrepancias.");

    expect(Object.keys(found).length).toBe(LIBRARY.length);
  });


  it("el año coincide con la fecha de publicación de Wikidata", { timeout: 120_000 }, async () => {
    const withId = LIBRARY.filter((b) => b.wikidata);
    const query = `SELECT ?item (MIN(?d) AS ?date) WHERE { VALUES ?item { ${withId.map((b) => `wd:${b.wikidata}`).join(" ")} } OPTIONAL { ?item wdt:P577 ?d } } GROUP BY ?item`;
    const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
      headers: { "user-agent": USER_AGENT, accept: "application/sparql-results+json" },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { results: { bindings: { item: { value: string }; date?: { value: string } }[] } };
    const years = new Map(body.results.bindings.map((r) => [r.item.value.split("/").at(-1)!, r.date ? Number(r.date.value.slice(0, 4)) : null]));
    const mismatches = withId.filter((b) => years.get(b.wikidata!) != null && years.get(b.wikidata!) !== b.year).map((b) => `${b.id}: ${b.year} frente a ${years.get(b.wikidata!)}`);
    const withoutDate = withId.filter((b) => years.get(b.wikidata!) == null).map((b) => b.id);
    console.log("Sin fecha en Wikidata:", withoutDate.join(", ") || "ninguna");
    expect(mismatches).toEqual([]);
  });
});

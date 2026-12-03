/**
 * Comprobación de la línea del tiempo de Historia (consultas REALES).
 * Solo se ejecuta con VERITAS_LIVE=1.
 *  - Cada identificador de Wikidata existe y su año coincide con el de VERITAS.
 *  - Cada prueba de fecha se cumple: el valor en Wikidata o la frase en el texto original.
 *  - Cada enlace externo responde.
 *
 *   VERITAS_LIVE=1 npx vitest run src/history.verify.test.ts
 */
import { USER_AGENT } from "@veritas/source-connectors";
import { describe, expect, it } from "vitest";
import { HISTORY } from "./content/history";

const live = process.env.VERITAS_LIVE === "1";
const headers = { "user-agent": USER_AGENT };
const pause = () => new Promise((r) => setTimeout(r, 800));

type Binding = { item: { value: string }; p: { value: string }; v: { value: string } };

describe.skipIf(!live)("Historia frente a sus fuentes (en directo)", () => {
  it("las fechas coinciden con Wikidata", { timeout: 120_000 }, async () => {
    const ids = HISTORY.map((h) => `wd:${h.wikidata}`).join(" ");
    const query = `SELECT ?item ?p ?v WHERE { VALUES ?item { ${ids} } VALUES ?p { wdt:P571 wdt:P577 wdt:P585 } ?item ?p ?v }`;
    const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
      headers: { ...headers, accept: "application/sparql-results+json" },
    });
    expect(res.status).toBe(200);
    const rows = ((await res.json()) as { results: { bindings: Binding[] } }).results.bindings;
    const values = (qid: string, prop?: string) =>
      rows.filter((r) => r.item.value.endsWith(`/${qid}`) && (!prop || r.p.value.endsWith(`/${prop}`))).map((r) => r.v.value.slice(0, 10));

    const problems: string[] = [];
    for (const h of HISTORY) {
      const all = values(h.wikidata);
      if (!all.length) problems.push(`${h.id}: ${h.wikidata} sin fechas en Wikidata`);
      else if (!all.some((v) => v.startsWith(h.date.slice(0, 4))))
        problems.push(`${h.id}: año ${h.date.slice(0, 4)} frente a ${all.join(", ")}`);
      for (const e of h.evidence)
        if (e.kind === "wikidata" && !values(h.wikidata, e.property).includes(e.value))
          problems.push(`${h.id}: ${e.property}=${e.value} no está en Wikidata`);
    }
    expect(problems).toEqual([]);
  });

  it("la fecha figura en el texto original", { timeout: 180_000 }, async () => {
    const problems: string[] = [];
    for (const h of HISTORY)
      for (const e of h.evidence) {
        if (e.kind !== "text") continue;
        const res = await fetch(e.url, { headers });
        const text = (await res.text()).replace(/\s+/g, " ");
        if (!res.ok || !text.includes(e.phrase)) problems.push(`${h.id}: «${e.phrase}» no aparece en ${e.url} (HTTP ${res.status})`);
        await pause();
      }
    expect(problems).toEqual([]);
  });

  it("los enlaces externos responden", { timeout: 180_000 }, async () => {
    const problems: string[] = [];
    for (const h of HISTORY)
      for (const l of h.links) {
        if (l.internal) continue;
        const res = await fetch(l.href, { headers, redirect: "follow" });
        if (!res.ok) problems.push(`${h.id}: ${l.href} → HTTP ${res.status}`);
        await pause();
      }
    expect(problems).toEqual([]);
  });
});

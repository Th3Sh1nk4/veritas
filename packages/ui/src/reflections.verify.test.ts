/**
 * Comprobación de la Reflexión del día (consultas REALES). Solo con VERITAS_LIVE=1.
 * Cada cita debe aparecer literalmente en su fuente (sin etiquetas HTML ni llamadas de nota).
 *
 *   VERITAS_LIVE=1 npx vitest run src/reflections.verify.test.ts
 */
import { USER_AGENT } from "@veritas/source-connectors";
import { describe, expect, it } from "vitest";
import { QUOTES } from "./content/reflections";

const live = process.env.VERITAS_LIVE === "1";

function plain(html: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", laquo: "«", raquo: "»" };
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/gs, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/g, (m, n: string) => named[n] ?? m)
    .replace(/\s+/g, " ");
}

describe.skipIf(!live)("Reflexión del día frente a sus fuentes (en directo)", () => {
  it("cada cita figura literalmente en su fuente", { timeout: 180_000 }, async () => {
    const pages = new Map<string, string>();
    const problems: string[] = [];
    for (const q of QUOTES) {
      if (!pages.has(q.source.url)) {
        const res = await fetch(q.source.url, { headers: { "user-agent": USER_AGENT } });
        pages.set(q.source.url, res.ok ? plain(await res.text()) : `HTTP ${res.status}`);
        await new Promise((r) => setTimeout(r, 800));
      }
      if (!pages.get(q.source.url)!.includes(q.check)) problems.push(`${q.id}: «${q.check}» no aparece en ${q.source.url}`);
    }
    expect(problems).toEqual([]);
  });
});

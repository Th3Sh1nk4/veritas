/**
 * Validación de citas: comprueba que el fragmento que la IA dice haber copiado aparece realmente en
 * la fuente. Es la defensa principal contra citas inventadas o alteradas.
 *
 * La comparación tolera diferencias tipográficas (espacios, comillas, guiones, mayúsculas) pero
 * NO cambios de palabras o cifras.
 */

export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟«»″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/­/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type CitationCheck =
  | { validated: true; note: string }
  | { validated: false; note: string };

const MIN_FRAGMENT = 20;

export function checkQuote(quote: string, sourceText: string): CitationCheck {
  const q = normalizeForMatch(quote).replace(/^["']|["']$/g, "");
  if (q.length < 12) return { validated: false, note: "La cita es demasiado corta para comprobarla." };
  const src = normalizeForMatch(sourceText);
  if (src.includes(q)) return { validated: true, note: "Cita encontrada literalmente en la fuente." };

  // Citas con elipsis: cada fragmento debe aparecer, en orden.
  const fragments = q.split(/\s*(?:\.\.\.|…|\[\.\.\.\]|\(\.\.\.\))\s*/).filter((f) => f.length > 0);
  if (fragments.length > 1 && fragments.every((f) => f.length >= MIN_FRAGMENT)) {
    let from = 0;
    for (const f of fragments) {
      const at = src.indexOf(f, from);
      if (at < 0) return { validated: false, note: "Algún fragmento de la cita no aparece en la fuente." };
      from = at + f.length;
    }
    return { validated: true, note: "Cita encontrada en la fuente (con fragmentos omitidos marcados con elipsis)." };
  }
  return { validated: false, note: "La cita no aparece literalmente en la fuente consultada." };
}

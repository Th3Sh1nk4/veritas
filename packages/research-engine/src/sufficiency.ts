import type { Verdict } from "@veritas/shared";
import type { EvidenceForConclusion } from "./model";
import type { ClaimAssessment } from "./schemas";

/**
 * Reglas deterministas de suficiencia, aplicadas DESPUÉS de la IA.
 * Garantizan las reglas del proyecto aunque el modelo se equivoque:
 *  - «Verificado» exige al menos una evidencia validada que la respalde.
 *  - «Falso» exige al menos una evidencia validada que la contradiga.
 *  - Ningún veredicto puede citar evidencias inexistentes o de otra afirmación.
 *  - Confianza «alta» exige al menos dos fuentes validadas de dominios distintos, una primaria.
 */

export interface GuardResult {
  assessment: ClaimAssessment;
  /** Explicación de lo que se corrigió (se añade a las limitaciones del informe). */
  adjustments: string[];
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export function applySufficiencyRules(a: ClaimAssessment, evidence: EvidenceForConclusion[]): GuardResult {
  const adjustments: string[] = [];
  const own = new Map(evidence.filter((e) => e.claim_id === a.claim_id).map((e) => [e.index, e]));

  const keep = (ids: number[], field: string) => {
    const valid = [...new Set(ids)].filter((i) => own.has(i));
    if (valid.length !== ids.length) adjustments.push(`Se descartaron referencias a evidencias inexistentes en «${field}».`);
    return valid;
  };
  const evidence_for = keep(a.evidence_for, "a favor");
  const evidence_against = keep(a.evidence_against, "en contra");

  let verdict: Verdict | null = a.verdict;
  let confidence = a.confidence;
  const validatedFor = evidence_for.map((i) => own.get(i)!).filter((e) => e.validated);
  const validatedAgainst = evidence_against.map((i) => own.get(i)!).filter((e) => e.validated);

  if (verdict === "verificado" && validatedFor.length === 0) {
    verdict = "no-demostrado";
    adjustments.push("Se cambió «Verificado» por «No demostrado»: ninguna evidencia a favor pudo comprobarse literalmente en su fuente.");
  }
  if (verdict === "falso" && validatedAgainst.length === 0) {
    verdict = "evidencia-insuficiente";
    adjustments.push("Se cambió «Falso» por «Evidencia insuficiente»: ninguna evidencia en contra pudo comprobarse literalmente en su fuente.");
  }

  if (verdict === null) confidence = null;
  else if (confidence === null) confidence = "low";

  if (confidence === "high") {
    const supporting = verdict === "falso" ? validatedAgainst : validatedFor;
    const domains = new Set(supporting.map((e) => hostOf(e.source_url)));
    const hasPrimary = supporting.some((e) => e.source_tier === "primary");
    if (domains.size < 2 || !hasPrimary) {
      confidence = "medium";
      adjustments.push("Se rebajó la confianza a «media»: la confianza alta exige al menos dos fuentes independientes comprobadas, una de ellas primaria.");
    }
  }

  return { assessment: { ...a, verdict, confidence, evidence_for, evidence_against }, adjustments };
}

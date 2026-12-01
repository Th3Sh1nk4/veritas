import { VERDICTS } from "@veritas/shared";
import { z } from "zod";

/**
 * Esquemas de salida de cada etapa del motor.
 * Se envían a la API como «structured outputs» (la respuesta debe cumplirlos) y además se
 * validan aquí: la salida de un modelo nunca se usa sin comprobar.
 * Sin límites numéricos en el esquema (no todos se admiten en salidas estructuradas): se
 * comprueban en código.
 */

export const CLAIM_TYPES = ["fact", "opinion", "interpretation", "prediction", "accusation", "conclusion"] as const;

export const ExtractedClaim = z.strictObject({
  id: z.string().describe("Identificador corto: c1, c2…"),
  text: z.string().describe("La afirmación concreta, reformulada de forma autónoma y fiel al original"),
  type: z.enum(CLAIM_TYPES),
  checkable: z.boolean().describe("true si se puede contrastar con evidencias"),
  why_not_checkable: z.string().nullable(),
  speaker: z.string().nullable(),
  stated_at: z.string().nullable().describe("Fecha en que se hizo la afirmación, si consta"),
  context: z.string().nullable(),
});

export const ExtractionResult = z.strictObject({
  author: z.string().nullable(),
  date: z.string().nullable(),
  place: z.string().nullable(),
  original_context: z.string().nullable().describe("Acontecimiento o contexto original, si consta"),
  claims: z.array(ExtractedClaim),
});
export type ExtractionResult = z.infer<typeof ExtractionResult>;
export type ExtractedClaim = z.infer<typeof ExtractedClaim>;

export const EvidenceItem = z.strictObject({
  claim_id: z.string(),
  stance: z.enum(["supports", "contradicts", "context"]),
  source_tier: z.enum(["primary", "secondary"]),
  source_url: z.string(),
  source_title: z.string(),
  publisher: z.string().nullable(),
  source_date: z.string().nullable(),
  quote: z.string().describe("Fragmento LITERAL copiado de la fuente, sin modificar, de 1 a 3 frases"),
  summary: z.string().describe("Qué aporta esta evidencia, en una o dos frases"),
});

export const ResearchResult = z.strictObject({
  evidence: z.array(EvidenceItem),
  search_notes: z.string().describe("Qué se buscó, qué no se encontró y qué fuentes no estaban accesibles"),
  circular_sourcing: z.string().nullable().describe("Fuentes que se citan entre sí sin aportar información independiente"),
});
export type ResearchResult = z.infer<typeof ResearchResult>;
export type EvidenceItem = z.infer<typeof EvidenceItem>;

export const ClaimAssessment = z.strictObject({
  claim_id: z.string(),
  verdict: z.enum(VERDICTS).nullable(),
  confidence: z.enum(["low", "medium", "high"]).nullable(),
  explanation: z.string().describe("Explicación sencilla, comprensible para cualquier persona"),
  evidence_for: z.array(z.number().int()).describe("Índices de las evidencias que respaldan la conclusión"),
  evidence_against: z.array(z.number().int()).describe("Índices de las evidencias que la contradicen"),
});

export const ConclusionResult = z.strictObject({
  assessments: z.array(ClaimAssessment),
  summary_short: z.string().describe("Nivel 1 — resumen en 2 o 3 frases"),
  summary_plain: z.string().describe("Nivel 2 — explicación sencilla, sin tecnicismos"),
  analysis_full: z.string().describe("Nivel 3 — análisis completo"),
  context: z.string(),
  omitted_info: z.string().nullable(),
  limitations: z.string(),
  contradictions: z.string().nullable(),
  methodology: z.string(),
});
export type ConclusionResult = z.infer<typeof ConclusionResult>;
export type ClaimAssessment = z.infer<typeof ClaimAssessment>;

/** Límites que se comprueban en código. */
export const LIMITS = {
  maxClaims: 6,
  maxEvidence: 24,
  maxQuoteChars: 1200,
} as const;

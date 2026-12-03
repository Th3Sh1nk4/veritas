import { checkQuote } from "./citations";
import { FetchError, type FetchedPage, type PageFetcher } from "./fetcher";
import {
  addUsage,
  emptyUsage,
  type EvidenceForConclusion,
  type InvestigationInput,
  type ResearchModel,
  MAX_WEB_FETCHES,
  MAX_WEB_SEARCHES,
  type Usage,
} from "./model";
import { LIMITS, type ClaimAssessment, type ConclusionResult, type EvidenceItem, type ExtractedClaim, type ExtractionResult } from "./schemas";
import { applySufficiencyRules } from "./sufficiency";

export type Stage = "extracting" | "researching" | "validating" | "concluding";

/**
 * Progreso de una investigación (0-100). Cada etapa ocupa un tramo; dentro de él, el avance se
 * calcula con datos reales cuando existen (búsquedas realizadas, fuentes comprobadas). El total es
 * aproximado: la interfaz lo presenta así.
 */
export interface Progress {
  stage: Stage;
  percent: number;
  detail: string | null;
}

export const STAGE_RANGES: Record<Stage, [number, number]> = {
  extracting: [2, 12],
  researching: [12, 60],
  validating: [60, 82],
  concluding: [82, 96],
};

export function stagePercent(stage: Stage, fraction: number): number {
  const [from, to] = STAGE_RANGES[stage];
  return Math.round(from + (to - from) * Math.min(Math.max(fraction, 0), 1));
}

export interface ValidatedEvidence extends EvidenceItem {
  index: number;
  validated: boolean;
  validation_note: string;
}

export interface InvestigationReport {
  extraction: ExtractionResult;
  claims: ExtractedClaim[];
  evidence: ValidatedEvidence[];
  /** Páginas descargadas para validar citas (se guardan como snapshots). */
  pages: FetchedPage[];
  conclusion: ConclusionResult;
  /** Correcciones aplicadas por las reglas de suficiencia. */
  adjustments: string[];
  searchNotes: string;
  usage: Usage;
  engine: { provider: string; model: string; version: string };
  retrievedAt: string;
}

export const ENGINE_VERSION = "0.1.0";

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!);
      }
    }),
  );
  return out;
}

/**
 * Ejecuta una investigación completa.
 *
 * Etapas (las 12 del diseño, agrupadas):
 *  1-2  extracción y clasificación de afirmaciones ............ IA (extract)
 *  3-6  planificación, búsqueda, extracción y normalización .... IA con búsqueda web (research)
 *  11   validación de citas .................................... determinista (este archivo)
 *  7-10 evaluación, contradicciones, suficiencia y conclusión .. IA (conclude) + reglas deterministas
 *  12   almacenamiento y auditoría ............................. el trabajador (apps/worker)
 */
export async function runInvestigation(
  input: InvestigationInput,
  deps: {
    model: ResearchModel;
    fetcher: PageFetcher;
    onStage?: (stage: Stage) => Promise<void> | void;
    onProgress?: (progress: Progress) => void;
    now?: Date;
  },
): Promise<InvestigationReport> {
  const now = deps.now ?? new Date();
  const today = now.toISOString().slice(0, 10);
  let usage = emptyUsage();

  let lastPercent = 0;
  const report = (stage: Stage, fraction: number, detail: string | null) => {
    // El porcentaje nunca retrocede.
    lastPercent = Math.max(lastPercent, stagePercent(stage, fraction));
    deps.onProgress?.({ stage, percent: lastPercent, detail });
  };

  // 1-2 · Extracción y clasificación
  await deps.onStage?.("extracting");
  report("extracting", 0, "Leyendo el contenido");
  const ex = await deps.model.extract(input, today);
  usage = addUsage(usage, ex.usage);
  const claims = ex.result.claims.slice(0, LIMITS.maxClaims);
  const claimIds = new Set(claims.map((c) => c.id));
  const checkable = claims.filter((c) => c.checkable);

  // 3-6 · Investigación
  let rawEvidence: EvidenceItem[] = [];
  let searchNotes = "No había afirmaciones verificables que investigar.";
  if (checkable.length > 0) {
    await deps.onStage?.("researching");
    report("researching", 0, `${checkable.length} ${checkable.length === 1 ? "afirmación verificable" : "afirmaciones verificables"}`);
    let searches = 0;
    let reads = 0;
    const budget = MAX_WEB_SEARCHES + MAX_WEB_FETCHES;
    const context = [ex.result.author && `Autor: ${ex.result.author}`, ex.result.date && `Fecha: ${ex.result.date}`, ex.result.place && `Lugar: ${ex.result.place}`, ex.result.original_context]
      .filter(Boolean)
      .join("\n");
    const rs = await deps.model.research(checkable, context, today, {
      onToolUse: (tool) => {
        if (tool === "web_search") searches++;
        else reads++;
        // Se reserva un 10 % del tramo para la respuesta final del modelo.
        report("researching", ((searches + reads) / budget) * 0.9, `Búsquedas realizadas: ${searches} · páginas leídas: ${reads}`);
      },
    });
    usage = addUsage(usage, rs.usage);
    searchNotes = rs.result.search_notes + (rs.result.circular_sourcing ? `\nFuentes circulares: ${rs.result.circular_sourcing}` : "");
    rawEvidence = rs.result.evidence
      .filter((e) => claimIds.has(e.claim_id) && /^https?:\/\//.test(e.source_url))
      .map((e) => ({ ...e, quote: e.quote.slice(0, LIMITS.maxQuoteChars) }))
      .slice(0, LIMITS.maxEvidence);
  }

  // 11 · Validación de citas (antes de concluir, para que la conclusión sepa qué está comprobado)
  await deps.onStage?.("validating");
  const urls = [...new Set(rawEvidence.map((e) => e.source_url))];
  const fetched = new Map<string, FetchedPage | string>();
  let checked = 0;
  report("validating", 0, urls.length ? `Comprobando fuentes: 0 de ${urls.length}` : "No hay fuentes que comprobar");
  await mapLimit(urls, 4, async (url) => {
    try {
      fetched.set(url, await deps.fetcher.fetch(url));
    } catch (e) {
      fetched.set(url, e instanceof FetchError ? e.message : "Error al descargar la fuente");
    }
    checked++;
    report("validating", checked / urls.length, `Comprobando fuentes: ${checked} de ${urls.length}`);
  });
  const evidence: ValidatedEvidence[] = rawEvidence.map((e, index) => {
    const page = fetched.get(e.source_url);
    if (!page || typeof page === "string") {
      return { ...e, index, validated: false, validation_note: `No se pudo comprobar la cita: ${page ?? "fuente no descargada"}.` };
    }
    const check = checkQuote(e.quote, page.text);
    return { ...e, index, validated: check.validated, validation_note: check.note };
  });
  const pages = [...fetched.values()].filter((p): p is FetchedPage => typeof p !== "string");

  // 7-10 · Evaluación y conclusión
  await deps.onStage?.("concluding");
  report("concluding", 0.1, "Evaluando las evidencias y redactando el informe");
  const forModel: EvidenceForConclusion[] = evidence.map((e) => ({
    index: e.index,
    claim_id: e.claim_id,
    stance: e.stance,
    source_tier: e.source_tier,
    source_url: e.source_url,
    source_title: e.source_title,
    publisher: e.publisher,
    quote: e.quote,
    summary: e.summary,
    validated: e.validated,
    validation_note: e.validation_note,
  }));
  const cs = await deps.model.conclude(claims, forModel, searchNotes, today);
  usage = addUsage(usage, cs.usage);

  // Reglas deterministas de suficiencia + una valoración por cada afirmación
  const adjustments: string[] = [];
  const byClaim = new Map(cs.result.assessments.filter((a) => claimIds.has(a.claim_id)).map((a) => [a.claim_id, a]));
  const assessments: ClaimAssessment[] = claims.map((c) => {
    const a = byClaim.get(c.id) ?? {
      claim_id: c.id,
      verdict: null,
      confidence: null,
      explanation: "No se pudo evaluar esta afirmación.",
      evidence_for: [],
      evidence_against: [],
    };
    const guarded = applySufficiencyRules(a, forModel);
    adjustments.push(...guarded.adjustments.map((m) => `${c.id}: ${m}`));
    return guarded.assessment;
  });

  const limitations = adjustments.length
    ? `${cs.result.limitations}\n\nCorrecciones automáticas de VERITAS:\n${adjustments.map((a) => `- ${a}`).join("\n")}`
    : cs.result.limitations;

  return {
    extraction: ex.result,
    claims,
    evidence,
    pages,
    conclusion: { ...cs.result, assessments, limitations },
    adjustments,
    searchNotes,
    usage,
    engine: { ...deps.model.info, version: ENGINE_VERSION },
    retrievedAt: now.toISOString(),
  };
}

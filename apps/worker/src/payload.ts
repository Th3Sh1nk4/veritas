import type { InvestigationReport } from "@veritas/research-engine";
import { normalizeForMatch } from "@veritas/research-engine";
import { createHash } from "node:crypto";

/** Convierte el informe del motor en el JSON que guarda research.save_investigation_report. */
export function buildReportPayload(report: InvestigationReport, changeReason: string | null) {
  const pageByUrl = new Map(report.pages.map((p) => [p.url, p]));
  const assessments = new Map(report.conclusion.assessments.map((a) => [a.claim_id, a]));
  const c = report.conclusion;

  return {
    version: {
      summary_short: c.summary_short,
      summary_plain: c.summary_plain,
      analysis_full: c.analysis_full,
      context: c.context,
      omitted_info: c.omitted_info,
      limitations: c.limitations,
      contradictions: c.contradictions,
      methodology: c.methodology,
      change_reason: changeReason,
      claims_summary: {
        author: report.extraction.author,
        date: report.extraction.date,
        place: report.extraction.place,
        original_context: report.extraction.original_context,
      },
      engine_info: {
        engine: report.engine,
        usage: report.usage,
        search_notes: report.searchNotes,
        retrieved_at: report.retrievedAt,
        adjustments: report.adjustments,
      },
    },
    claims: report.claims.map((claim, position) => {
      const a = assessments.get(claim.id);
      return {
        key: claim.id,
        text: claim.text,
        normalized_hash: createHash("sha256").update(normalizeForMatch(claim.text)).digest("hex"),
        claim_type: claim.type,
        speaker: claim.speaker,
        context: claim.context ?? claim.why_not_checkable,
        checkable: claim.checkable,
        position,
        assessment: {
          verdict: a?.verdict ?? null,
          confidence: a?.confidence ?? null,
          explanation: a?.explanation ?? "No se pudo evaluar esta afirmación.",
        },
      };
    }),
    snapshots: report.pages.map((p) => ({
      url: p.url,
      content_sha256: p.sha256,
      http_status: p.status,
      content_type: p.contentType,
      title: p.title,
      byte_size: p.byteSize,
      retrieved_at: report.retrievedAt,
    })),
    evidence: report.evidence.map((e) => {
      // El snapshot se asocia por la URL final descargada (puede diferir tras una redirección).
      const page = pageByUrl.get(e.source_url) ?? report.pages.find((p) => p.url.replace(/\/$/, "") === e.source_url.replace(/\/$/, ""));
      return {
        claim_key: e.claim_id,
        stance: e.stance,
        source_tier: e.source_tier,
        summary: e.summary,
        source_url: e.source_url,
        source_title: e.source_title,
        publisher: e.publisher,
        source_date: e.source_date,
        quote: e.quote,
        quote_validated: e.validated,
        validation_note: e.validation_note,
        position: e.index,
        snapshot_url: page?.url ?? null,
      };
    }),
  };
}

/** Coste estimado en dólares con las tarifas publicadas (se guarda para medir el coste real). */
export function estimateCostUsd(u: InvestigationReport["usage"], prices = { input: 4, output: 20, cacheRead: 0.2 }): number {
  const tokens = (u.inputTokens * prices.input + u.outputTokens * prices.output + u.cacheReadTokens * prices.cacheRead) / 1_000_000;
  return Math.round(tokens * 10_000) / 10_000;
}

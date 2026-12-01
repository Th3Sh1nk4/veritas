import { emptyUsage, type InvestigationReport } from "@veritas/research-engine";
import { describe, expect, it } from "vitest";
import { buildReportPayload, estimateCostUsd } from "./payload";

const report: InvestigationReport = {
  extraction: { author: "Ana", date: null, place: null, original_context: null, claims: [] },
  claims: [{ id: "c1", text: "El paro bajó", type: "fact", checkable: true, why_not_checkable: null, speaker: "Ana", stated_at: null, context: null }],
  evidence: [
    { index: 0, claim_id: "c1", stance: "supports", source_tier: "primary", source_url: "https://www.ine.es/epa", source_title: "EPA", publisher: "INE", source_date: null, quote: "q", summary: "s", validated: true, validation_note: "ok" },
  ],
  pages: [{ url: "https://www.ine.es/epa/", status: 200, contentType: "text/html", title: "EPA", text: "", sha256: "f".repeat(64), byteSize: 1 }],
  conclusion: {
    assessments: [{ claim_id: "c1", verdict: "verificado", confidence: "medium", explanation: "e", evidence_for: [0], evidence_against: [] }],
    summary_short: "a", summary_plain: "b", analysis_full: "c", context: "d", omitted_info: null, limitations: "l", contradictions: null, methodology: "m",
  },
  adjustments: [],
  searchNotes: "n",
  usage: { ...emptyUsage(), inputTokens: 100_000, outputTokens: 10_000 },
  engine: { provider: "anthropic", model: "claude-opus-5-5", version: "0.1.0" },
  retrievedAt: "2026-12-02T10:00:00.000Z",
};

describe("payload del informe", () => {
  it("asocia la evidencia al snapshot aunque la URL final tenga una barra de más", () => {
    const p = buildReportPayload(report, null);
    expect(p.evidence[0]).toMatchObject({ claim_key: "c1", quote_validated: true, snapshot_url: "https://www.ine.es/epa/" });
    expect(p.claims[0]).toMatchObject({ key: "c1", claim_type: "fact", assessment: { verdict: "verificado", confidence: "medium" } });
    expect(p.claims[0]!.normalized_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(p.version.engine_info.engine.model).toBe("claude-opus-5-5");
  });

  it("estima el coste en tokens con las tarifas de Opus 5.5", () => {
    expect(estimateCostUsd(report.usage)).toBe(0.6); // 0,1 M × 4 $ + 0,01 M × 20 $
  });
});

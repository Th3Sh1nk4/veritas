import type { Verdict } from "@veritas/shared";
import type { VerificationInput } from "@veritas/validation";
import type { VeritasSupabase } from "./client";

export type InvestigationStatus = "queued" | "running" | "completed" | "failed" | "cancelled";
export type InvestigationStage = "extracting" | "researching" | "validating" | "concluding" | "saving" | null;

export interface InvestigationSummary {
  id: string;
  status: InvestigationStatus;
  stage: InvestigationStage;
  input_kind: string;
  input_text: string | null;
  input_url: string | null;
  current_version: number;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  /** 0-100, aproximado (ver research.investigations.progress). */
  progress: number;
  progress_detail: string | null;
}

export interface ReportEvidence {
  id: string;
  stance: "supports" | "contradicts" | "context";
  source_tier: "primary" | "secondary";
  summary: string;
  source_url: string | null;
  source_title: string | null;
  publisher: string | null;
  source_date: string | null;
  quote: string | null;
  quote_validated: boolean;
  validation_note: string | null;
  position: number;
}

export interface ReportClaim {
  assessment_id: string;
  claim_id: string;
  text: string;
  claim_type: string;
  checkable: boolean;
  speaker: string | null;
  verdict: Verdict | null;
  confidence: "low" | "medium" | "high" | null;
  explanation: string;
  evidence: ReportEvidence[];
}

export interface ReportVersion {
  id: string;
  version: number;
  created_at: string;
  summary_short: string | null;
  summary_plain: string | null;
  analysis_full: string | null;
  context: string | null;
  omitted_info: string | null;
  limitations: string | null;
  contradictions: string | null;
  methodology: string;
  change_reason: string | null;
  claims_summary: { author?: string | null; date?: string | null; place?: string | null; original_context?: string | null };
  engine_info: { engine?: { model?: string; version?: string }; retrieved_at?: string };
}

export interface InvestigationReport {
  version: ReportVersion;
  claims: ReportClaim[];
  versions: { version: number; created_at: string; change_reason: string | null }[];
}

export class InvestigationError extends Error {
  constructor(
    message: string,
    readonly code: "daily_limit" | "not_signed_in" | "unknown",
  ) {
    super(message);
  }
}

const SUMMARY_COLUMNS =
  "id, status, stage, input_kind, input_text, input_url, current_version, error_message, created_at, started_at, finished_at, progress, progress_detail";

/** Crea una investigación en la cola. El trabajador la procesará en segundo plano. */
export async function createInvestigation(client: VeritasSupabase, userId: string, input: VerificationInput): Promise<string> {
  const row: { owner_id: string; input_kind: string; input_text: string | null; input_url: string | null } = {
    owner_id: userId,
    input_kind: input.kind,
    input_text: input.kind === "text" ? input.text : null,
    input_url: input.kind === "url" ? input.url : null,
  };
  const { data, error } = await client.schema("research").from("investigations").insert(row).select("id").single();
  if (error) {
    if (error.message.includes("daily_limit_reached"))
      throw new InvestigationError("Has alcanzado el límite de 10 verificaciones en 24 horas. Podrás hacer más mañana.", "daily_limit");
    throw new InvestigationError("No se ha podido enviar la verificación. Inténtalo de nuevo.", "unknown");
  }
  return (data as { id: string }).id;
}

export async function getInvestigation(client: VeritasSupabase, id: string): Promise<InvestigationSummary | null> {
  const { data, error } = await client.schema("research").from("investigations").select(SUMMARY_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as InvestigationSummary | null;
}

/** ¿Está el motor de verificación procesando la cola? null si no se puede saber. */
export async function getEngineStatus(client: VeritasSupabase): Promise<{ active: boolean; lastSeen: string | null } | null> {
  const { data, error } = await client.schema("research").rpc("engine_status");
  const row = (Array.isArray(data) ? data[0] : data) as { active?: boolean; last_seen?: string | null } | null;
  if (error || !row) return null;
  return { active: row.active === true, lastSeen: row.last_seen ?? null };
}

/** Mensaje comprensible para un error al leer datos de la plataforma. */
export function describeLoadError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(msg))
    return "No hay conexión con el servidor de VERITAS. Comprueba tu conexión a Internet y vuelve a intentarlo.";
  return `El servidor de VERITAS ha respondido con un error (${msg.slice(0, 140)}). Vuelve a intentarlo; si se repite, avísanos.`;
}

/** Cuántas investigaciones van por delante en la cola (0 si ya está en curso). */
export async function getQueuePosition(client: VeritasSupabase, id: string): Promise<number | null> {
  const { data, error } = await client.schema("research").rpc("queue_position", { inv_id: id });
  if (error) return null;
  return typeof data === "number" ? data : null;
}

export async function listMyInvestigations(client: VeritasSupabase, limit = 10): Promise<InvestigationSummary[]> {
  const { data, error } = await client
    .schema("research")
    .from("investigations")
    .select(SUMMARY_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as InvestigationSummary[];
}

/** Lee el informe de una versión (la más reciente si no se indica). Respeta RLS. */
export async function getInvestigationReport(
  client: VeritasSupabase,
  investigationId: string,
  version?: number,
): Promise<InvestigationReport | null> {
  const research = client.schema("research");
  const { data: versions, error: vErr } = await research
    .from("investigation_versions")
    .select("version, created_at, change_reason")
    .eq("investigation_id", investigationId)
    .order("version", { ascending: false });
  if (vErr) throw new Error(vErr.message);
  if (!versions?.length) return null;
  const wanted = version ?? (versions[0] as { version: number }).version;

  const { data: v, error } = await research
    .from("investigation_versions")
    .select("id, version, created_at, summary_short, summary_plain, analysis_full, context, omitted_info, limitations, contradictions, methodology, change_reason, claims_summary, engine_info")
    .eq("investigation_id", investigationId)
    .eq("version", wanted)
    .single();
  if (error) throw new Error(error.message);
  const ver = v as ReportVersion;

  const { data: assessments, error: aErr } = await research
    .from("claim_assessments")
    .select("id, claim_id, verdict, confidence, explanation, claims(text, claim_type, checkable, speaker), evidence(id, stance, source_tier, summary, source_url, source_title, publisher, source_date, quote, quote_validated, validation_note, position)")
    .eq("version_id", ver.id);
  if (aErr) throw new Error(aErr.message);

  type Row = {
    id: string;
    claim_id: string;
    verdict: Verdict | null;
    confidence: ReportClaim["confidence"];
    explanation: string;
    claims: { text: string; claim_type: string; checkable: boolean; speaker: string | null } | null;
    evidence: ReportEvidence[];
  };
  const claims: ReportClaim[] = ((assessments ?? []) as unknown as Row[]).map((a) => ({
    assessment_id: a.id,
    claim_id: a.claim_id,
    text: a.claims?.text ?? "",
    claim_type: a.claims?.claim_type ?? "fact",
    checkable: a.claims?.checkable ?? true,
    speaker: a.claims?.speaker ?? null,
    verdict: a.verdict,
    confidence: a.confidence,
    explanation: a.explanation,
    evidence: [...(a.evidence ?? [])].sort((x, y) => x.position - y.position),
  }));
  // Afirmaciones verificables primero.
  claims.sort((x, y) => Number(y.checkable) - Number(x.checkable));

  return { version: ver, claims, versions: versions as InvestigationReport["versions"] };
}

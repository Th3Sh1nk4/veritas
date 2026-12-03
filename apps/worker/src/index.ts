/**
 * VERITAS — trabajador de investigaciones.
 *
 * Toma investigaciones de la cola (research.investigations con status = 'queued'), ejecuta el motor
 * y guarda el informe. Así una investigación larga no depende de que la app siga abierta.
 *
 * Uso:   pnpm --filter @veritas/worker dev      (bucle continuo)
 *        pnpm --filter @veritas/worker once     (procesa como máximo una y termina)
 *
 * Requiere en .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y ANTHROPIC_API_KEY.
 */
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";
import {
  AnthropicResearchModel,
  ModelOutputError,
  runInvestigation,
  SafeFetcher,
  type InvestigationInput,
} from "@veritas/research-engine";
import { isSecretSupabaseKey } from "@veritas/validation";
import { buildReportPayload, estimateCostUsd } from "./payload";
import { createThrottledWriter } from "./throttle";

const POLL_MS = 3_000;
const once = process.argv.includes("--once");

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Falta ${name} en .env.local. El trabajador no puede arrancar.`);
    process.exit(1);
  }
  return value;
}

const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
requireEnv("ANTHROPIC_API_KEY");
if (!isSecretSupabaseKey(serviceKey)) {
  console.error("SUPABASE_SERVICE_ROLE_KEY no parece una clave de servidor (sb_secret_… o service_role).");
  process.exit(1);
}

const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const research = db.schema("research");
const model = new AnthropicResearchModel({ client: new Anthropic(), model: "claude-opus-5-5", effort: "high" });
const fetcher = new SafeFetcher();

interface InvestigationRow {
  id: string;
  input_kind: string;
  input_text: string | null;
  input_url: string | null;
  current_version: number;
}

/** Mensaje comprensible para la persona usuaria; el detalle técnico solo va al registro. */
function userMessage(error: unknown): string {
  if (error instanceof ModelOutputError && error.kind === "refusal")
    return "El sistema de IA no ha podido analizar este contenido. Prueba a reformularlo.";
  if (error instanceof Anthropic.RateLimitError) return "El servicio está saturado. Vuelve a intentarlo en unos minutos.";
  if (error instanceof Anthropic.AuthenticationError) return "Error de configuración del servicio de IA.";
  return "No se ha podido completar la investigación. Vuelve a intentarlo más tarde.";
}

async function processOne(): Promise<boolean> {
  const { data, error } = await research.rpc("claim_next_investigation");
  if (error) throw new Error(`No se pudo leer la cola: ${error.message}`);
  const job = (data as InvestigationRow[] | null)?.[0];
  if (!job) return false;

  const started = Date.now();
  console.log(`▶ ${job.id} (${job.input_kind})`);
  const input: InvestigationInput | null =
    job.input_kind === "text" && job.input_text
      ? { kind: "text", text: job.input_text }
      : job.input_kind === "url" && job.input_url
        ? { kind: "url", url: job.input_url }
        : null;

  // El progreso se guarda como mucho una vez cada 1,5 s; el último valor siempre se escribe.
  const progress = createThrottledWriter<{ progress: number; progress_detail: string | null }>(1_500, async (v) => {
    await research.from("investigations").update(v).eq("id", job.id);
  });

  try {
    if (!input) throw new Error(`Tipo de entrada no admitido todavía: ${job.input_kind}`);
    const report = await runInvestigation(input, {
      model,
      fetcher,
      onStage: async (stage) => {
        console.log(`  · ${stage}`);
        await research.from("investigations").update({ stage }).eq("id", job.id);
      },
      onProgress: (p) => progress.push({ progress: p.percent, progress_detail: p.detail }),
    });
    await progress.flush();
    await research
      .from("investigations")
      .update({ stage: "saving", progress: 97, progress_detail: "Guardando el informe" })
      .eq("id", job.id);
    const payload = buildReportPayload(report, job.current_version > 0 ? "Nueva ejecución del motor de verificación." : null);
    const { data: version, error: saveError } = await research.rpc("save_investigation_report", { inv_id: job.id, payload });
    if (saveError) throw new Error(`No se pudo guardar el informe: ${saveError.message}`);

    const u = report.usage;
    console.log(
      `✔ ${job.id} v${version} en ${Math.round((Date.now() - started) / 1000)} s · ` +
        `${u.inputTokens} tokens entrada, ${u.outputTokens} salida, ${u.webSearches} búsquedas, ${u.webFetches} lecturas · ` +
        `≈ ${estimateCostUsd(u)} $ en tokens (+ búsquedas)`,
    );
  } catch (e) {
    await progress.flush().catch(() => {});
    console.error(`✖ ${job.id}:`, e instanceof Error ? e.message : e);
    await research
      .from("investigations")
      .update({ status: "failed", stage: null, error_message: userMessage(e), finished_at: new Date().toISOString() })
      .eq("id", job.id);
    await db.schema("ops").from("audit_logs").insert({
      actor_type: "service",
      action: "investigation.failed",
      entity_type: "investigation",
      entity_id: job.id,
      metadata: { error: e instanceof Error ? e.message.slice(0, 500) : String(e).slice(0, 500) },
    });
  }
  return true;
}

async function main() {
  console.log(`Trabajador VERITAS en marcha (${model.info.model}). ${once ? "Modo: una investigación." : "Esperando investigaciones…"}`);
  let stop = false;
  process.on("SIGINT", () => {
    console.log("Deteniendo tras la investigación en curso…");
    stop = true;
  });
  let lastRequeue = 0;
  let lastHeartbeat = 0;
  const heartbeat = async () => {
    const { error } = await db
      .schema("ops")
      .from("engine_heartbeat")
      .upsert({ id: 1, last_seen: new Date().toISOString(), engine: model.info.model }, { onConflict: "id" });
    if (error) console.error("No se pudo enviar la señal de vida:", error.message);
  };
  while (!stop) {
    if (Date.now() - lastHeartbeat > 30_000) {
      await heartbeat();
      lastHeartbeat = Date.now();
    }
    if (Date.now() - lastRequeue > 60_000) {
      await research.rpc("requeue_stale_investigations", { max_minutes: 15 });
      lastRequeue = Date.now();
    }
    const worked = await processOne().catch((e) => {
      console.error(e instanceof Error ? e.message : e);
      return false;
    });
    if (once) break;
    if (!worked) await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

void main();

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { conclusionSystem, extractionSystem, researchSystem, wrapUntrusted } from "./prompts";
import {
  ConclusionResult,
  ExtractionResult,
  ResearchResult,
  type ExtractedClaim,
} from "./schemas";

/** Consumo de una llamada, para medir el coste real de cada investigación. */
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  webSearches: number;
  webFetches: number;
}

export const emptyUsage = (): Usage => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, webSearches: 0, webFetches: 0 });

export function addUsage(a: Usage, b: Usage): Usage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens,
    webSearches: a.webSearches + b.webSearches,
    webFetches: a.webFetches + b.webFetches,
  };
}

export type InvestigationInput = { kind: "text"; text: string } | { kind: "url"; url: string };

export interface EvidenceForConclusion {
  index: number;
  claim_id: string;
  stance: string;
  source_tier: string;
  source_url: string;
  source_title: string;
  publisher: string | null;
  quote: string;
  summary: string;
  validated: boolean;
  validation_note: string;
}

/**
 * Adaptador de IA intercambiable. El resto del motor solo conoce esta interfaz:
 * cambiar de proveedor o de modelo no obliga a reescribir el sistema.
 */
export interface ResearchModel {
  readonly info: { provider: string; model: string };
  extract(input: InvestigationInput, today: string): Promise<{ result: ExtractionResult; usage: Usage }>;
  research(
    claims: ExtractedClaim[],
    context: string,
    today: string,
    hooks?: ResearchHooks,
  ): Promise<{ result: ResearchResult; usage: Usage }>;
  conclude(
    claims: ExtractedClaim[],
    evidence: EvidenceForConclusion[],
    notes: string,
    today: string,
  ): Promise<{ result: ConclusionResult; usage: Usage }>;
}

/** Avisos en tiempo real durante la investigación (para mostrar el progreso). */
export interface ResearchHooks {
  /** Se llama cada vez que el modelo lanza una búsqueda o lee una página. */
  onToolUse?: (tool: "web_search" | "web_fetch") => void;
}

export class ModelOutputError extends Error {
  constructor(
    message: string,
    readonly kind: "refusal" | "max_tokens" | "invalid_output" | "paused",
  ) {
    super(message);
  }
}

export const MAX_WEB_SEARCHES = 8;
export const MAX_WEB_FETCHES = 6;
const WEB_SEARCH = { type: "web_search_20260209", name: "web_search", max_uses: MAX_WEB_SEARCHES } as const;
const WEB_FETCH = { type: "web_fetch_20260209", name: "web_fetch", max_uses: MAX_WEB_FETCHES, max_content_tokens: 20_000 } as const;
const BETAS = ["server-side-fallback-2026-07-01"] as const;
const MAX_PAUSE_RESUMES = 4;

export class AnthropicResearchModel implements ResearchModel {
  readonly info: { provider: string; model: string };
  private readonly client: Anthropic;

  constructor(opts: { client?: Anthropic; model?: string; effort?: "low" | "medium" | "high" | "xhigh" | "max" } = {}) {
    this.client = opts.client ?? new Anthropic();
    this.info = { provider: "anthropic", model: opts.model ?? "claude-opus-5-5" };
    this.effort = opts.effort ?? "high";
  }

  private readonly effort: "low" | "medium" | "high" | "xhigh" | "max";

  /**
   * Una llamada con salida estructurada. Gestiona las pausas de las herramientas de servidor
   * (pause_turn), las negativas (refusal) y valida la salida con Zod.
   */
  private async call<S extends z.ZodType>(
    schema: S,
    system: string,
    user: string,
    tools: Anthropic.Beta.BetaToolUnion[],
    hooks: ResearchHooks = {},
  ): Promise<{ result: z.infer<S>; usage: Usage }> {
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: user }];
    let usage = emptyUsage();

    for (let attempt = 0; attempt <= MAX_PAUSE_RESUMES; attempt++) {
      const stream = this.client.beta.messages.stream({
        model: this.info.model,
        max_tokens: 32_000,
        betas: [...BETAS],
        fallbacks: "default",
        system,
        messages,
        ...(tools.length ? { tools } : {}),
        output_config: { effort: this.effort, format: betaZodOutputFormat(schema) },
      });
      if (hooks.onToolUse) {
        stream.on("streamEvent", (event) => {
          if (event.type === "content_block_start" && event.content_block.type === "server_tool_use") {
            const name = event.content_block.name;
            if (name === "web_search" || name === "web_fetch") hooks.onToolUse?.(name);
          }
        });
      }
      const message = await stream.finalMessage();
      usage = addUsage(usage, {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
        webSearches: message.usage.server_tool_use?.web_search_requests ?? 0,
        webFetches: message.usage.server_tool_use?.web_fetch_requests ?? 0,
      });

      if (message.stop_reason === "pause_turn") {
        // Reenviar el turno pausado tal cual: el servidor continúa donde lo dejó.
        messages.push({ role: "assistant", content: message.content });
        continue;
      }
      if (message.stop_reason === "refusal") {
        throw new ModelOutputError("El modelo ha declinado analizar este contenido.", "refusal");
      }
      if (message.stop_reason === "max_tokens") {
        throw new ModelOutputError("La respuesta del modelo superó la longitud máxima.", "max_tokens");
      }

      const text = message.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("")
        .trim();
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new ModelOutputError("La respuesta del modelo no es JSON válido.", "invalid_output");
      }
      const parsed = schema.safeParse(json);
      if (!parsed.success) throw new ModelOutputError(`Salida inválida: ${parsed.error.message}`, "invalid_output");
      return { result: parsed.data, usage };
    }
    throw new ModelOutputError("La investigación se pausó demasiadas veces.", "paused");
  }

  extract(input: InvestigationInput, today: string) {
    const content =
      input.kind === "url"
        ? `Analiza la publicación de este enlace (léela con web_fetch):\n${wrapUntrusted("contenido_usuario", input.url)}`
        : `Analiza este contenido:\n${wrapUntrusted("contenido_usuario", input.text)}`;
    return this.call(ExtractionResult, extractionSystem(today), content, input.kind === "url" ? [WEB_FETCH] : []);
  }

  research(claims: ExtractedClaim[], context: string, today: string, hooks: ResearchHooks = {}) {
    const list = claims.map((c) => `- ${c.id} [${c.type}] ${c.text}${c.context ? ` (contexto: ${c.context})` : ""}`).join("\n");
    const content = `Investiga estas afirmaciones verificables:\n${wrapUntrusted("contenido_usuario", list)}\n\nContexto conocido:\n${wrapUntrusted(
      "contenido_usuario",
      context || "(ninguno)",
    )}`;
    return this.call(ResearchResult, researchSystem(today), content, [WEB_SEARCH, WEB_FETCH], hooks);
  }

  conclude(claims: ExtractedClaim[], evidence: EvidenceForConclusion[], notes: string, today: string) {
    const content = [
      "Afirmaciones:",
      wrapUntrusted("contenido_usuario", JSON.stringify(claims, null, 2)),
      "Evidencias reunidas (validated indica si la cita se encontró literalmente en la fuente):",
      wrapUntrusted("evidencias", JSON.stringify(evidence, null, 2)),
      "Notas de la investigación:",
      wrapUntrusted("evidencias", notes),
    ].join("\n\n");
    return this.call(ConclusionResult, conclusionSystem(today), content, []);
  }
}

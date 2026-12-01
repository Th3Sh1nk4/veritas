import {
  getInvestigation,
  getInvestigationReport,
  listMyInvestigations,
  type InvestigationReport,
  type InvestigationStage,
  type InvestigationSummary,
  type ReportClaim,
  type ReportEvidence,
} from "@veritas/api-client";
import type { UserPreferences } from "@veritas/validation";
import { CircleCheck, CircleDashed, ExternalLink, History, LoaderCircle, TriangleAlert } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { VerdictBadge } from "../components/verdict-badge";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { useNavigation } from "../lib/navigation-context";
import { usePreferences } from "../lib/preferences";

const POLL_MS = 3_000;

export function investigationHref(id: string): string {
  return `/investigacion/${id}`;
}

const dateFmt = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short" });
const formatDate = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : "—");

const STEPS: { stage: Exclude<InvestigationStage, null> | "queued"; label: string }[] = [
  { stage: "queued", label: "En cola" },
  { stage: "extracting", label: "Identificando las afirmaciones" },
  { stage: "researching", label: "Buscando documentos y fuentes" },
  { stage: "validating", label: "Comprobando que las citas existen en sus fuentes" },
  { stage: "concluding", label: "Evaluando las evidencias y redactando el informe" },
  { stage: "saving", label: "Guardando el informe" },
];

function Progress({ inv }: { inv: InvestigationSummary }) {
  const current = inv.status === "queued" ? "queued" : (inv.stage ?? "extracting");
  const currentIndex = STEPS.findIndex((s) => s.stage === current);
  return (
    <GlassCard>
      <h2 className="text-xl font-semibold">Investigando…</h2>
      <p role="status" aria-live="polite" className="mt-2 font-semibold">
        {STEPS[currentIndex]?.label ?? "Procesando"}
      </p>
      <ol className="mt-4 flex flex-col gap-2">
        {STEPS.map((s, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const Icon = done ? CircleCheck : active ? LoaderCircle : CircleDashed;
          return (
            <li key={s.stage} className={cn("flex items-center gap-3", !done && !active && "text-muted")}>
              <Icon aria-hidden="true" className={cn("size-5 shrink-0", active && "animate-spin")} />
              <span>
                {s.label}
                <span className="sr-only">{done ? " (hecho)" : active ? " (en curso)" : " (pendiente)"}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">
        Suele tardar entre uno y tres minutos. Puedes cerrar esta página: la investigación continúa en el servidor y la
        encontrarás en «Tus verificaciones».
      </p>
    </GlassCard>
  );
}

const TYPE_LABELS: Record<string, string> = {
  fact: "Hecho",
  opinion: "Opinión",
  interpretation: "Interpretación",
  prediction: "Predicción",
  accusation: "Acusación",
  conclusion: "Conclusión",
};
const CONFIDENCE_LABELS = { low: "baja", medium: "media", high: "alta" } as const;
const STANCE_LABELS = { supports: "Evidencias a favor", contradicts: "Evidencias en contra", context: "Contexto" } as const;

function Paragraphs({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return (
    <>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="mt-2 whitespace-pre-line">
          {p}
        </p>
      ))}
    </>
  );
}

function EvidenceItem({ e }: { e: ReportEvidence }) {
  return (
    <li className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full border border-border-strong px-2 py-0.5 font-semibold">
          {e.source_tier === "primary" ? "Fuente primaria" : "Fuente secundaria"}
        </span>
        {e.quote_validated ? (
          <span className="inline-flex items-center gap-1 font-semibold text-tone-positive">
            <CircleCheck aria-hidden="true" className="size-4" /> Cita comprobada en la fuente
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-tone-warning">
            <TriangleAlert aria-hidden="true" className="size-4" /> Cita no comprobada
          </span>
        )}
      </div>
      {e.source_url && (
        <a href={e.source_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 font-semibold underline">
          {e.source_title || e.source_url}
          <ExternalLink aria-hidden="true" className="size-4" />
          <span className="sr-only">(se abre en una ventana nueva)</span>
        </a>
      )}
      {(e.publisher || e.source_date) && <p className="text-sm text-muted">{[e.publisher, e.source_date].filter(Boolean).join(" · ")}</p>}
      {e.quote && <blockquote className="mt-2 border-l-4 border-accent pl-3 italic">«{e.quote}»</blockquote>}
      <p className="mt-2">{e.summary}</p>
      {!e.quote_validated && e.validation_note && <p className="mt-1 text-sm text-muted">{e.validation_note}</p>}
    </li>
  );
}

function ClaimCard({ claim, level }: { claim: ReportClaim; level: UserPreferences["readingLevel"] }) {
  const groups = (["supports", "contradicts", "context"] as const)
    .map((stance) => ({ stance, items: claim.evidence.filter((e) => e.stance === stance) }))
    .filter((g) => g.items.length > 0);
  const evidenceList = (
    <div className="mt-3 flex flex-col gap-4">
      {groups.map((g) => (
        <section key={g.stance}>
          <h4 className="font-semibold">
            {STANCE_LABELS[g.stance]} ({g.items.length})
          </h4>
          <ul className="mt-2 flex flex-col gap-3">
            {g.items.map((e) => (
              <EvidenceItem key={e.id} e={e} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  return (
    <li>
      <GlassCard>
        <p className="text-sm font-semibold text-muted">
          {TYPE_LABELS[claim.claim_type] ?? claim.claim_type}
          {claim.speaker ? ` · ${claim.speaker}` : ""}
        </p>
        <h3 className="mt-1 font-serif text-xl font-semibold">«{claim.text}»</h3>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {claim.verdict ? (
            <VerdictBadge verdict={claim.verdict} />
          ) : (
            <span className="rounded-full border border-border-strong px-3 py-1 text-sm font-bold">Sin clasificación</span>
          )}
          {claim.confidence && <span className="text-sm">Confianza: {CONFIDENCE_LABELS[claim.confidence]}</span>}
        </div>
        {level !== "resumen" && <p className="mt-3">{claim.explanation}</p>}
        {level === "completa" && groups.length > 0 && evidenceList}
        {level === "sencilla" && groups.length > 0 && (
          <details className="mt-3">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline">
              Ver las {claim.evidence.length} evidencias
            </summary>
            {evidenceList}
          </details>
        )}
        {level !== "resumen" && claim.checkable && groups.length === 0 && (
          <p className="mt-3 text-muted">No se encontraron evidencias para esta afirmación.</p>
        )}
      </GlassCard>
    </li>
  );
}

function ReadingLevelPicker({ value, onChange }: { value: UserPreferences["readingLevel"]; onChange: (v: UserPreferences["readingLevel"]) => void }) {
  const name = useId();
  const options = [
    ["resumen", "Resumen"],
    ["sencilla", "Explicación sencilla"],
    ["completa", "Análisis completo"],
  ] as const;
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Nivel de detalle</legend>
      <div className="glass inline-flex flex-wrap gap-1 rounded-2xl p-1">
        {options.map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-xl px-4 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
              value === v ? "bg-primary text-primary-foreground" : "hover:bg-foreground/8",
            )}
          >
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Report({ report, onVersion }: { report: InvestigationReport; onVersion: (v: number) => void }) {
  const { preferences } = usePreferences();
  const [level, setLevel] = useState(preferences.readingLevel);
  const v = report.version;
  const latest = report.versions[0]?.version ?? v.version;
  const summary = level === "resumen" ? v.summary_short : level === "sencilla" ? v.summary_plain : v.analysis_full;
  const meta = v.claims_summary ?? {};

  return (
    <div className="flex flex-col gap-6">
      {v.version !== latest && (
        <GlassCard role="note" className="border-tone-warning">
          <p className="font-semibold">Estás viendo la versión {v.version}, que ha sido corregida.</p>
          <button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => onVersion(latest)}>
            Ver la versión actual ({latest})
          </button>
        </GlassCard>
      )}

      <ReadingLevelPicker value={level} onChange={setLevel} />

      <GlassCard>
        <h2 className="text-2xl font-semibold">Conclusión</h2>
        <Paragraphs text={summary} />
        {(meta.author || meta.date || meta.place) && (
          <p className="mt-4 text-sm text-muted">
            Procedencia: {[meta.author && `autor ${meta.author}`, meta.date && `fecha ${meta.date}`, meta.place && `lugar ${meta.place}`].filter(Boolean).join(" · ")}
          </p>
        )}
      </GlassCard>

      <section aria-labelledby="claims-title">
        <h2 id="claims-title" className="mb-3 text-2xl font-semibold">
          Afirmaciones analizadas ({report.claims.length})
        </h2>
        <ul className="flex flex-col gap-4">
          {report.claims.map((c) => (
            <ClaimCard key={c.assessment_id} claim={c} level={level} />
          ))}
        </ul>
      </section>

      {level === "completa" && (
        <GlassCard>
          <h2 className="text-2xl font-semibold">Detalles de la investigación</h2>
          <Section title="Contexto"><Paragraphs text={v.context} /></Section>
          {v.omitted_info && <Section title="Información omitida"><Paragraphs text={v.omitted_info} /></Section>}
          {v.contradictions && <Section title="Contradicciones entre fuentes"><Paragraphs text={v.contradictions} /></Section>}
          <Section title="Limitaciones"><Paragraphs text={v.limitations} /></Section>
          <Section title="Metodología"><Paragraphs text={v.methodology} /></Section>
          <Section title="Datos técnicos">
            <p className="mt-2 text-sm">
              Fecha de consulta: {formatDate(v.engine_info?.retrieved_at ?? v.created_at)} · Motor {v.engine_info?.engine?.version ?? "—"} ·
              Modelo {v.engine_info?.engine?.model ?? "—"}
            </p>
          </Section>
        </GlassCard>
      )}

      {report.versions.length > 1 && (
        <GlassCard>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <History aria-hidden="true" className="size-5" /> Historial de correcciones
          </h2>
          <ol className="mt-3 flex flex-col gap-2">
            {report.versions.map((h) => (
              <li key={h.version}>
                <button
                  type="button"
                  onClick={() => onVersion(h.version)}
                  aria-current={h.version === v.version ? "true" : undefined}
                  className={cn("min-h-11 text-left underline", h.version === v.version && "font-bold")}
                >
                  Versión {h.version} · {formatDate(h.created_at)}
                  {h.change_reason ? ` — ${h.change_reason}` : ""}
                </button>
              </li>
            ))}
          </ol>
        </GlassCard>
      )}

      <p className="text-sm text-muted">
        Informe elaborado por un sistema automático que busca y contrasta fuentes. Puede contener errores: consulta siempre
        las fuentes enlazadas. Una cita marcada como «no comprobada» no se ha podido encontrar literalmente en su página.
      </p>
    </div>
  );
}

export function InvestigationScreen({ id }: { id: string }) {
  const { client, status } = useAuth();
  const [inv, setInv] = useState<InvestigationSummary | null | undefined>(undefined);
  const [report, setReport] = useState<InvestigationReport | null>(null);
  const [version, setVersion] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  // Estado de la investigación, consultado periódicamente mientras está en curso.
  useEffect(() => {
    if (!client) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const row = await getInvestigation(client, id);
        if (!active) return;
        setInv(row);
        if (row && (row.status === "queued" || row.status === "running")) timer = setTimeout(load, POLL_MS);
      } catch {
        if (active) setError("No se ha podido cargar la investigación. Comprueba tu conexión.");
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [client, id]);

  useEffect(() => {
    if (!client || inv?.status !== "completed") return;
    getInvestigationReport(client, id, version)
      .then(setReport)
      .catch(() => setError("No se ha podido cargar el informe."));
  }, [client, id, inv?.status, version]);

  let body: ReactNode;
  if (status === "loading" || (client && inv === undefined && !error)) {
    body = <GlassCard aria-busy="true"><p>Cargando…</p></GlassCard>;
  } else if (!client) {
    body = <GlassCard><p>Las cuentas no están activadas en esta instalación.</p></GlassCard>;
  } else if (error) {
    body = <GlassCard><p role="alert" className="font-semibold text-tone-negative">{error}</p></GlassCard>;
  } else if (inv === null) {
    body = (
      <GlassCard>
        <h2 className="text-xl font-semibold">No encontramos esta investigación</h2>
        <p className="mt-2">Puede que no exista o que pertenezca a otra cuenta.{status === "signed-out" ? " Entra en tu cuenta para ver tus verificaciones." : ""}</p>
        <ButtonLink href={status === "signed-out" ? "/cuenta" : "/verificar"} className="mt-4">
          {status === "signed-out" ? "Entrar" : "Nueva verificación"}
        </ButtonLink>
      </GlassCard>
    );
  } else if (inv && (inv.status === "queued" || inv.status === "running")) {
    body = <Progress inv={inv} />;
  } else if (inv && inv.status === "failed") {
    body = (
      <GlassCard>
        <h2 className="text-xl font-semibold">No se pudo completar</h2>
        <p role="alert" className="mt-2">{inv.error_message ?? "Ha ocurrido un error."}</p>
        <ButtonLink href={`/verificar?q=${encodeURIComponent(inv.input_text ?? inv.input_url ?? "")}`} className="mt-4">
          Volver a intentarlo
        </ButtonLink>
      </GlassCard>
    );
  } else if (report) {
    body = <Report report={report} onVersion={setVersion} />;
  } else {
    body = <GlassCard aria-busy="true"><p>Cargando el informe…</p></GlassCard>;
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="animate-rise">
        <p className="font-semibold text-muted">Investigación</p>
        {inv && (
          <>
            <h1 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
              {inv.input_kind === "url" ? (
                <span className="break-all">{inv.input_url}</span>
              ) : (
                <>«{(inv.input_text ?? "").slice(0, 280)}{(inv.input_text ?? "").length > 280 ? "…" : ""}»</>
              )}
            </h1>
            <p className="mt-2 text-sm text-muted">Enviada el {formatDate(inv.created_at)}</p>
          </>
        )}
        {!inv && <h1 className="mt-1 font-serif text-3xl font-semibold">Investigación</h1>}
      </header>
      {body}
    </div>
  );
}

const STATUS_LABELS: Record<InvestigationSummary["status"], string> = {
  queued: "En cola",
  running: "Investigando",
  completed: "Terminada",
  failed: "No completada",
  cancelled: "Cancelada",
};

/** Lista de las últimas verificaciones de la persona (solo con sesión iniciada). */
export function MyInvestigations() {
  const { client, status } = useAuth();
  const { Link } = useNavigation();
  const [items, setItems] = useState<InvestigationSummary[] | null>(null);

  useEffect(() => {
    if (!client || status !== "signed-in") return;
    listMyInvestigations(client).then(setItems).catch(() => setItems([]));
  }, [client, status]);

  if (status !== "signed-in" || !items || items.length === 0) return null;
  return (
    <section aria-labelledby="mis-verificaciones" className="mt-10">
      <h2 id="mis-verificaciones" className="mb-3 text-2xl font-semibold">
        Tus verificaciones
      </h2>
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={investigationHref(i.id)}
              className="glass flex flex-wrap items-center justify-between gap-2 rounded-xl p-4 text-foreground no-underline hover:shadow-raised"
            >
              <span className="min-w-0 flex-1 truncate font-semibold">{i.input_text ?? i.input_url}</span>
              <span className="text-sm text-muted">
                {STATUS_LABELS[i.status]} · {formatDate(i.created_at)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

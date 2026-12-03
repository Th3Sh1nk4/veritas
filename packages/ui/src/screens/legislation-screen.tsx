import {
  BoeClient,
  BoeTextClient,
  SOURCE_TERMS,
  type BoeAnalysis,
  type BoeNorm,
  type BoeNormStatus,
  type BoeTextBlock,
  type BoeTextBlockRef,
} from "@veritas/source-connectors";
import { CircleCheck, CircleX, ExternalLink, Info, RefreshCw, Scale, Search, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import { cn } from "../lib/cn";
import { useNavigation } from "../lib/navigation-context";
import { useSources } from "../lib/sources";

export const CONSTITUTION_ID = "BOE-A-1978-31229";
const BOE_ID = /^BOE-[A-Z]-\d{4}-\d{1,6}$/;

export function legislationHref(id?: string): string {
  return id ? `/legislacion?id=${encodeURIComponent(id)}` : "/legislacion";
}

const dateFmt = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-ES", { dateStyle: "long", timeZone: "UTC" }) : "—";

const STATUS: Record<BoeNormStatus, { label: string; tone: string; icon: typeof CircleCheck; help: string }> = {
  in_force: { label: "Vigente", tone: "text-tone-positive border-tone-positive/40 bg-tone-positive/14", icon: CircleCheck, help: "Según el BOE, la norma no está derogada ni anulada." },
  repealed: { label: "Derogada", tone: "text-tone-negative border-tone-negative/40 bg-tone-negative/14", icon: CircleX, help: "Según el BOE, la norma está derogada: ya no está en vigor." },
  annulled: { label: "Anulada", tone: "text-tone-negative border-tone-negative/40 bg-tone-negative/14", icon: CircleX, help: "Según el BOE, la norma ha sido anulada." },
  expired: { label: "Vigencia agotada", tone: "text-tone-dated border-tone-dated/40 bg-tone-dated/14", icon: TriangleAlert, help: "Según el BOE, la norma ha agotado su vigencia." },
  unknown: { label: "Situación sin confirmar", tone: "text-tone-neutral border-tone-neutral/40 bg-tone-neutral/14", icon: Info, help: "El listado del BOE no indica si está derogada. Abre la ficha para consultarlo." },
};

function StatusBadge({ status }: { status: BoeNormStatus }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold", s.tone)}>
      <Icon aria-hidden="true" className="size-4" />
      {s.label}
    </span>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline">
      {children}
      <ExternalLink aria-hidden="true" className="size-4" />
      <span className="sr-only">(se abre en una ventana nueva)</span>
    </a>
  );
}

function ErrorRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="font-semibold text-tone-negative">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        <RefreshCw aria-hidden="true" /> Reintentar
      </Button>
    </div>
  );
}

function Disclaimer() {
  return (
    <p className="text-sm text-muted">
      Información de carácter informativo: no sustituye al asesoramiento jurídico. Los textos consolidados del BOE son de carácter informativo;
      solo la edición oficial del Boletín Oficial del Estado tiene validez jurídica. {SOURCE_TERMS.boe.attribution} (
      <a href={SOURCE_TERMS.boe.link} target="_blank" rel="noopener noreferrer" className="underline">
        www.boe.es<span className="sr-only"> (se abre en una ventana nueva)</span>
      </a>
      ).
    </p>
  );
}

// ---------------------------------------------------------------------------------------------
// Búsqueda
// ---------------------------------------------------------------------------------------------
type SearchState = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; results: BoeNorm[] };

function SearchPanel({ boe }: { boe: BoeClient }) {
  const { Link } = useNavigation();
  const [title, setTitle] = useState("");
  const [textQ, setTextQ] = useState("");
  const [onlyCurrent, setOnlyCurrent] = useState(true);
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [formError, setFormError] = useState<string | null>(null);
  const titleId = useId();
  const textId = useId();
  const currentId = useId();

  const run = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      setState({ kind: "done", results: await boe.searchConsolidated({ title, text: textQ, onlyCurrent, limit: 20 }) });
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "No se ha podido buscar en el BOE." });
    }
  }, [boe, title, textQ, onlyCurrent]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 && textQ.trim().length < 3) {
      setFormError("Escribe al menos una palabra de tres letras en el título o en el texto.");
      return;
    }
    setFormError(null);
    void run();
  }

  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">Buscar una ley o norma</h2>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2" role="search" aria-label="Buscar en la legislación consolidada">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={titleId} className="font-semibold">Palabras del título</label>
          <input id={titleId} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="por ejemplo: vivienda" className="min-h-12 rounded-xl border border-border-strong bg-background-raised/80 px-4 text-lg" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={textId} className="font-semibold">Palabras del texto</label>
          <input id={textId} value={textQ} onChange={(e) => setTextQ(e.target.value)} placeholder="por ejemplo: alquiler" className="min-h-12 rounded-xl border border-border-strong bg-background-raised/80 px-4 text-lg" />
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <input id={currentId} type="checkbox" checked={onlyCurrent} onChange={(e) => setOnlyCurrent(e.target.checked)} className="size-6 accent-[var(--v-foreground)]" />
          <label htmlFor={currentId}>Solo normas cuya vigencia no se ha agotado</label>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" size="lg" disabled={state.kind === "loading"}>
            <Search aria-hidden="true" /> {state.kind === "loading" ? "Buscando…" : "Buscar en el BOE"}
          </Button>
          {formError && <p role="alert" className="mt-2 font-semibold text-tone-negative">{formError}</p>}
        </div>
      </form>

      <div className="mt-5" aria-live="polite">
        {state.kind === "error" && <ErrorRetry message={state.message} onRetry={() => void run()} />}
        {state.kind === "done" && state.results.length === 0 && <p>No se han encontrado normas consolidadas con esas palabras.</p>}
        {state.kind === "done" && state.results.length > 0 && (
          <>
            <p className="mb-3 text-muted">{state.results.length} resultados, de más reciente a más antiguo. La situación exacta se confirma en la ficha de cada norma.</p>
            <ul className="flex flex-col gap-2">
              {state.results.map((n) => (
                <li key={n.id}>
                  <Link href={legislationHref(n.id)} className="glass flex flex-col gap-1 rounded-xl p-4 text-foreground no-underline hover:shadow-raised">
                    <span className="text-sm font-semibold text-muted">
                      {n.rank} · {dateFmt(n.publicationDate)} · {n.id}
                    </span>
                    <span className="font-semibold">{n.title}</span>
                    {n.status === "expired" && <StatusBadge status="expired" />}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------------------------
// Ficha de una norma
// ---------------------------------------------------------------------------------------------
type Loaded<T> = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; value: T };

function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<Loaded<T>>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    fn()
      .then((value) => setState({ kind: "ready", value }))
      .catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : "No se ha podido cargar." }));
  }, deps);
  useEffect(load, [load]);
  return { state, retry: load };
}

function BlockText({ text, normId, block }: { text: BoeTextClient; normId: string; block: BoeTextBlockRef }) {
  const { state, retry } = useLoad<BoeTextBlock>(() => text.getBlock(normId, block.id), [text, normId, block.id]);
  if (state.kind === "loading") return <p aria-busy="true">Cargando «{block.title || block.id}»…</p>;
  if (state.kind === "error") return <ErrorRetry message={state.message} onRetry={retry} />;
  const b = state.value;
  const current = b.versions.at(-1);
  const older = b.versions.slice(0, -1).reverse();
  return (
    <article aria-labelledby={`blk-${b.id}`}>
      <h3 id={`blk-${b.id}`} className="font-serif text-2xl font-semibold">{b.title || "Texto"}</h3>
      {current && (
        <>
          <p className="mt-1 text-sm text-muted">
            Redacción vigente en el texto consolidado desde el {dateFmt(current.effectiveDate)}
            {current.normId && current.normId !== normId ? ` (introducida por ${current.normId})` : ""}.
          </p>
          <div className="mt-3 flex flex-col gap-2 text-lg leading-relaxed">
            {current.paragraphs
              .filter((p) => p.kind !== "articulo")
              .map((p, i) => (
                <p key={i} className={cn(p.kind.startsWith("nota_pie") && "text-sm text-muted", p.kind.startsWith("titulo") && "font-semibold")}>
                  {p.text}
                </p>
              ))}
          </div>
        </>
      )}
      {older.length > 0 && (
        <details className="mt-4">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline">
            Ver {older.length === 1 ? "la redacción anterior" : `las ${older.length} redacciones anteriores`}
          </summary>
          {older.map((v) => (
            <section key={`${v.normId}-${v.effectiveDate}`} className="mt-3 rounded-xl border border-border p-4">
              <h4 className="font-semibold">Redacción desde el {dateFmt(v.effectiveDate)} ({v.normId})</h4>
              {v.paragraphs.filter((p) => p.kind !== "articulo").map((p, i) => (
                <p key={i} className="mt-2">{p.text}</p>
              ))}
            </section>
          ))}
        </details>
      )}
    </article>
  );
}

function NormDetail({ id, boe, text }: { id: string; boe: BoeClient; text: BoeTextClient }) {
  const { Link } = useNavigation();
  const norm = useLoad<BoeNorm>(() => boe.getNorm(id), [boe, id]);
  const analysis = useLoad<BoeAnalysis>(() => text.getAnalysis(id), [text, id]);
  const index = useLoad<BoeTextBlockRef[]>(() => text.getIndex(id), [text, id]);
  const [blockId, setBlockId] = useState<string | null>(null);
  const selectId = useId();

  const blocks = index.state.kind === "ready" ? index.state.value : [];
  const firstArticle = useMemo(() => blocks.find((b) => /^a\d/.test(b.id)) ?? blocks[0], [blocks]);
  const selected = blocks.find((b) => b.id === blockId) ?? firstArticle;

  if (norm.state.kind === "loading") return <GlassCard aria-busy="true"><p>Cargando la ficha del BOE…</p></GlassCard>;
  if (norm.state.kind === "error") return <GlassCard><ErrorRetry message={norm.state.message} onRetry={norm.retry} /></GlassCard>;
  const n = norm.state.value;

  return (
    <div className="flex flex-col gap-6">
      <GlassCard>
        <p className="text-sm font-semibold text-muted">{n.rank} · {n.scope} · {n.id}</p>
        <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">{n.title}</h2>
        <div className="mt-3 flex flex-col gap-1">
          <StatusBadge status={n.status} />
          <p className="text-sm text-muted">{STATUS[n.status].help}</p>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <div><dt className="inline font-semibold">Departamento: </dt><dd className="inline">{n.department}</dd></div>
          {n.officialNumber && <div><dt className="inline font-semibold">Número oficial: </dt><dd className="inline">{n.officialNumber}</dd></div>}
          <div><dt className="inline font-semibold">Fecha de la disposición: </dt><dd className="inline">{dateFmt(n.dispositionDate)}</dd></div>
          <div><dt className="inline font-semibold">Publicada en el BOE: </dt><dd className="inline">{dateFmt(n.publicationDate)}</dd></div>
          <div><dt className="inline font-semibold">Entrada en vigor: </dt><dd className="inline">{dateFmt(n.effectiveDate)}</dd></div>
          <div><dt className="inline font-semibold">Consolidación: </dt><dd className="inline">{n.consolidationState}</dd></div>
          <div><dt className="inline font-semibold">Última actualización del texto: </dt><dd className="inline">{dateFmt(n.updatedAt)}</dd></div>
        </dl>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <ExtLink href={n.consolidatedUrl}>Texto consolidado en el BOE</ExtLink>
          {n.eliUrl && <ExtLink href={n.eliUrl}>Enlace permanente (ELI)</ExtLink>}
        </p>
      </GlassCard>

      <GlassCard>
        <h2 className="text-2xl font-semibold">Texto</h2>
        {index.state.kind === "loading" && <p aria-busy="true" className="mt-2">Cargando el índice…</p>}
        {index.state.kind === "error" && <div className="mt-2"><ErrorRetry message={index.state.message} onRetry={index.retry} /></div>}
        {index.state.kind === "ready" && selected && (
          <>
            <div className="mt-3 flex flex-col gap-1.5">
              <label htmlFor={selectId} className="font-semibold">Ir a</label>
              <select
                id={selectId}
                value={selected.id}
                onChange={(e) => setBlockId(e.target.value)}
                className="min-h-12 max-w-xl rounded-xl border border-border-strong bg-background-raised/80 px-3 text-lg"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>{b.title || b.id}</option>
                ))}
              </select>
              <p className="text-sm text-muted">{blocks.length} partes (preámbulo, títulos, artículos y disposiciones).</p>
            </div>
            <div className="mt-5">
              <BlockText key={selected.id} text={text} normId={id} block={selected} />
            </div>
          </>
        )}
      </GlassCard>

      <GlassCard>
        <h2 className="text-2xl font-semibold">Cambios y relaciones con otras normas</h2>
        {analysis.state.kind === "loading" && <p aria-busy="true" className="mt-2">Cargando…</p>}
        {analysis.state.kind === "error" && <div className="mt-2"><ErrorRetry message={analysis.state.message} onRetry={analysis.retry} /></div>}
        {analysis.state.kind === "ready" && (
          <div className="mt-3 flex flex-col gap-4">
            {analysis.state.value.subjects.length > 0 && <p><strong>Materias:</strong> {analysis.state.value.subjects.join(", ")}</p>}
            <section>
              <h3 className="text-lg font-semibold">Normas posteriores que la afectan ({analysis.state.value.later.length})</h3>
              {analysis.state.value.later.length === 0 ? (
                <p className="mt-1 text-muted">El BOE no registra normas posteriores que la modifiquen.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {analysis.state.value.later.map((r, i) => (
                    <li key={`${r.normId}-${i}`} className="flex flex-wrap gap-x-2">
                      <strong>{r.relation.toLowerCase()}</strong> {r.text}
                      {BOE_ID.test(r.normId) && <Link href={legislationHref(r.normId)} className="underline">({r.normId})</Link>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {analysis.state.value.earlier.length > 0 && (
              <details>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline">
                  Normas anteriores a las que afecta ({analysis.state.value.earlier.length})
                </summary>
                <ul className="mt-2 flex flex-col gap-2">
                  {analysis.state.value.earlier.map((r, i) => (
                    <li key={`${r.normId}-${i}`}>
                      <strong>{r.relation.toLowerCase()}</strong> {r.text} ({r.normId})
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </GlassCard>
    </div>
  );
}

export function LegislationScreen({ normId, clients }: { normId?: string | undefined; clients?: { boe: BoeClient; text: BoeTextClient } }) {
  const { Link } = useNavigation();
  const sources = useSources();
  const c = useMemo(() => clients ?? { boe: sources.boe, text: sources.boeText }, [clients, sources]);
  const validId = normId && BOE_ID.test(normId) ? normId : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="legislacion" />
      {validId ? (
        <>
          <p>
            <Link href={legislationHref()} className="font-semibold underline">← Volver a la búsqueda</Link>
          </p>
          <NormDetail key={validId} id={validId} boe={c.boe} text={c.text} />
        </>
      ) : (
        <>
          {normId && <p role="alert" className="font-semibold text-tone-negative">El identificador «{normId}» no es válido (ejemplo: BOE-A-1978-31229).</p>}
          <GlassCard className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Scale aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Constitución Española</h2>
                <p className="text-muted">Texto consolidado, artículo por artículo, con sus reformas.</p>
              </div>
            </div>
            <Link href={legislationHref(CONSTITUTION_ID)} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground no-underline">
              Leer la Constitución
            </Link>
          </GlassCard>
          <SearchPanel boe={c.boe} />
          <GlassCard>
            <h2 className="text-xl font-semibold">Próximamente</h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              <li>Votaciones y tramitación parlamentaria: el Congreso bloquea las consultas automáticas; estamos estudiando sus ficheros de datos abiertos.</li>
              <li>Explicaciones en lenguaje sencillo de cada norma (requieren el motor de IA, que se activará al final).</li>
              <li>Normativa autonómica y europea (EUR-Lex).</li>
            </ul>
          </GlassCard>
        </>
      )}
      <Disclaimer />
    </div>
  );
}

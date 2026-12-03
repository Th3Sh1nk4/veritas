import {
  BoeClient,
  EurostatClient,
  IneClient,
  INDICATORS,
  loadIndicator,
  MEDIA_DIRECTORY,
  MEDIA_KIND_LABEL,
  SOURCE_TERMS,
  type BoeDailySummary,
  type IndicatorData,
} from "@veritas/source-connectors";
import { ChevronLeft, ChevronRight, ExternalLink, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import { useNavigation } from "../lib/navigation-context";
import { useSources } from "../lib/sources";
import { formatIndicatorValue } from "./data-screen";

const MAX_DAYS_BACK = 10;
const PREVIEW_ITEMS = 8;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => isoDay(new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000));
/** «Jueves, 3 de diciembre de 2026» (solo la primera letra en mayúscula, como en español). */
export const longDate = (iso: string) => {
  const s = new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Fecha de hoy en Madrid (el BOE se publica con la fecha española). */
export function todayInMadrid(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
      {children}
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="sr-only">(se abre en una ventana nueva)</span>
    </a>
  );
}

// ---------------------------------------------------------------------------------------------
// Hoy en el BOE
// ---------------------------------------------------------------------------------------------
type BoeState = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; summary: BoeDailySummary; date: string };

/**
 * Busca el sumario de `date` o, si ese día no hay BOE (domingos, aún no publicado), el anterior
 * más cercano, hasta MAX_DAYS_BACK días.
 */
export async function findLatestSummary(boe: BoeClient, date: string, direction: -1 | 1 = -1): Promise<{ summary: BoeDailySummary; date: string } | null> {
  for (let i = 0; i < MAX_DAYS_BACK; i++) {
    const d = addDays(date, i * direction);
    try {
      return { summary: await boe.getDailySummary(d), date: d };
    } catch (e) {
      if ((e as { kind?: string }).kind !== "not_found") throw e;
    }
  }
  return null;
}

function BoeToday({ boe }: { boe: BoeClient }) {
  const today = todayInMadrid();
  const [target, setTarget] = useState<{ date: string; direction: -1 | 1 }>({ date: today, direction: -1 });
  const [state, setState] = useState<BoeState>({ kind: "loading" });

  const load = useCallback(() => {
    setState({ kind: "loading" });
    findLatestSummary(boe, target.date, target.direction)
      .then((r) => setState(r ? { kind: "ready", ...r } : { kind: "error", message: "No se ha encontrado ningún BOE publicado en esas fechas." }))
      .catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : "No se ha podido consultar el BOE." }));
  }, [boe, target]);
  useEffect(load, [load]);

  const sections = useMemo(() => {
    if (state.kind !== "ready") return [];
    const map = new Map<string, typeof state.summary.items>();
    for (const it of state.summary.items) map.set(it.section, [...(map.get(it.section) ?? []), it]);
    return [...map.entries()];
  }, [state]);

  return (
    <GlassCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Boletín Oficial del Estado</h2>
        {state.kind === "ready" && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setTarget({ date: addDays(state.date, -1), direction: -1 })}>
              <ChevronLeft aria-hidden="true" /> Día anterior
            </Button>
            <Button
              variant="secondary"
              disabled={state.date >= today}
              onClick={() => setTarget({ date: addDays(state.date, 1), direction: 1 })}
            >
              Día siguiente <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      <div className="mt-3" aria-live="polite">
        {state.kind === "loading" && <p aria-busy="true">Consultando el BOE…</p>}
        {state.kind === "error" && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="font-semibold text-tone-negative">{state.message}</p>
            <Button variant="secondary" onClick={load}>
              <RefreshCw aria-hidden="true" /> Reintentar
            </Button>
          </div>
        )}
        {state.kind === "ready" && (
          <>
            <p className="text-lg">
              <strong>{longDate(state.date)}</strong>
              {state.date !== today && target.date === today ? " (el BOE de hoy aún no está publicado o no hay edición)" : ""}:{" "}
              {state.summary.items.length} disposiciones y anuncios.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {sections.map(([name, items], idx) => (
                <details key={name} open={idx === 0} className="rounded-xl border border-border p-3">
                  <summary className="inline-flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 font-semibold">
                    <span>{name}</span>
                    <span className="text-sm font-normal text-muted">{items.length}</span>
                  </summary>
                  <ul className="mt-2 flex flex-col gap-3">
                    {items.slice(0, PREVIEW_ITEMS).map((it) => (
                      <li key={it.id}>
                        <p className="text-sm text-muted">{it.department}{it.heading ? ` · ${it.heading}` : ""}</p>
                        {it.urlHtml ? <Ext href={it.urlHtml}>{it.title}</Ext> : <span>{it.title}</span>}
                      </li>
                    ))}
                  </ul>
                  {items.length > PREVIEW_ITEMS && (
                    <p className="mt-2 text-sm text-muted">
                      Y {items.length - PREVIEW_ITEMS} más en el{" "}
                      {state.summary.editions[0]?.pdfUrl ? <Ext href={state.summary.editions[0].pdfUrl}>sumario oficial (PDF)</Ext> : "sumario oficial"}.
                    </p>
                  )}
                </details>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">{SOURCE_TERMS.boe.attribution}. Solo la edición oficial del BOE tiene validez jurídica.</p>
          </>
        )}
      </div>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------------------------
// Últimos datos oficiales
// ---------------------------------------------------------------------------------------------
function LatestData({ clients }: { clients: { ine: IneClient; eurostat: EurostatClient } }) {
  const [rows, setRows] = useState<(IndicatorData | { error: string; id: string })[] | null>(null);
  useEffect(() => {
    let active = true;
    Promise.all(
      INDICATORS.map((ind) => loadIndicator(ind, clients).catch((e: unknown) => ({ id: ind.id, error: e instanceof Error ? e.message : "Sin datos" }))),
    ).then((r) => active && setRows(r));
    return () => {
      active = false;
    };
  }, [clients]);

  return (
    <GlassCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Últimos datos oficiales</h2>
        <ButtonLink href="/datos" variant="secondary">Ver series y gráficos</ButtonLink>
      </div>
      {!rows && <p aria-busy="true" className="mt-3">Consultando INE y Eurostat…</p>}
      {rows && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => {
            if ("error" in r) {
              const ind = INDICATORS.find((i) => i.id === r.id)!;
              return (
                <li key={r.id} className="rounded-xl border border-border p-4">
                  <p className="font-semibold">{ind.title}</p>
                  <p role="alert" className="mt-1 text-sm text-tone-negative">{r.error}</p>
                </li>
              );
            }
            const last = r.points.at(-1);
            return (
              <li key={r.indicator.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold text-muted">{r.indicator.topic} · {r.source === "ine" ? "INE" : "Eurostat"}</p>
                <p className="font-semibold">{r.indicator.title}</p>
                {last ? (
                  <>
                    <p className="mt-1 font-serif text-2xl font-semibold">{formatIndicatorValue(r.indicator, last.value)}</p>
                    <p className="text-sm text-muted">{last.label}{last.provisional ? " · provisional" : ""}</p>
                  </>
                ) : (
                  <p className="text-sm text-muted">Sin datos</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------------------------
// Directorio de medios
// ---------------------------------------------------------------------------------------------
function MediaDirectory() {
  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">Medios de comunicación</h2>
      <p className="mt-2 max-w-3xl">
        Enlaces a la portada de cada medio, en orden alfabético. VERITAS no reproduce sus titulares ni sus textos: la mayoría de los
        medios reservan esos derechos y algunos solo permiten enlazar a su página principal. Estamos pidiendo autorización a un
        conjunto plural de medios para poder comparar cómo cubren una misma noticia.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {MEDIA_DIRECTORY.map((m) => (
          <li key={m.name}>
            <a
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              className="glass flex min-h-14 items-center justify-between gap-2 rounded-xl px-4 py-2 text-foreground no-underline hover:shadow-raised"
            >
              <span>
                <span className="block font-semibold">{m.name}</span>
                <span className="block text-sm text-muted">
                  {MEDIA_KIND_LABEL[m.kind]}
                  {m.publicBroadcaster ? " · pública" : ""}
                </span>
              </span>
              <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
              <span className="sr-only">(se abre en una ventana nueva)</span>
            </a>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}

function CheckWhatYouRead() {
  const { Link } = useNavigation();
  return (
    <GlassCard className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold">¿Has leído una noticia y quieres comprobarla?</h2>
        <p className="mt-1 text-muted">Pega una frase o el enlace en el verificador, o revisa sus cifras con las herramientas de auditoría estadística.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/verificar">Verificar</ButtonLink>
        <Link href="/auditoria-estadistica" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 font-semibold text-foreground no-underline">
          Auditoría estadística
        </Link>
      </div>
    </GlassCard>
  );
}

export function NewsScreen({ clients }: { clients?: { boe: BoeClient; ine: IneClient; eurostat: EurostatClient } }) {
  const sources = useSources();
  const c = useMemo(() => clients ?? { boe: sources.boe, ine: sources.ine, eurostat: sources.eurostat }, [clients, sources]);
  const dataClients = useMemo(() => ({ ine: c.ine, eurostat: c.eurostat }), [c]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="actualidad" />
      <CheckWhatYouRead />
      <BoeToday boe={c.boe} />
      <LatestData clients={dataClients} />
      <MediaDirectory />
    </div>
  );
}

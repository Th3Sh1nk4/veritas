import {
  EurostatClient,
  IneClient,
  INDICATORS,
  loadEuReference,
  loadIndicator,
  PENDING_TOPICS,
  SOURCE_TERMS,
  type EuReference,
  type Indicator,
  type IndicatorData,
} from "@veritas/source-connectors";
import { ExternalLink, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { LineChart } from "../components/line-chart";
import { PageHeader } from "../components/page-header";
import { cn } from "../lib/cn";
import { useSources } from "../lib/sources";

const FREQ_LABEL = { monthly: "Mensual", quarterly: "Trimestral", annual: "Anual" } as const;
const STEPS_PER_YEAR = { monthly: 12, quarterly: 4, annual: 1 } as const;
const SOURCE_NAME = { ine: "INE", eurostat: "Eurostat" } as const;

export function formatIndicatorValue(ind: Pick<Indicator, "format">, v: number): string {
  switch (ind.format) {
    case "percent":
      return `${v.toLocaleString("es-ES", { maximumFractionDigits: 2 })} %`;
    case "euros":
      return v.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    case "thousands":
      return `${v.toLocaleString("es-ES", { maximumFractionDigits: 1 })} mil personas`;
    case "people":
      return v >= 1e6 ? `${(v / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} millones` : v.toLocaleString("es-ES");
    default:
      return v.toLocaleString("es-ES", { maximumFractionDigits: 1 });
  }
}

/**
 * Variación respecto al mismo periodo del año anterior (evita comparar trimestres con pagas extra
 * contra trimestres sin ellas). Las tasas se comparan en puntos porcentuales.
 */
export function yearOnYear(data: IndicatorData): { text: string; from: string } | null {
  const steps = STEPS_PER_YEAR[data.indicator.frequency];
  const last = data.points.at(-1);
  if (!last) return null;
  const target = `${Number(last.date.slice(0, 4)) - 1}${last.date.slice(4)}`;
  const prev = data.points.find((p) => p.date === target) ?? data.points[data.points.length - 1 - steps];
  if (!prev) return null;
  if (data.indicator.format === "percent") {
    const pp = last.value - prev.value;
    return { text: `${pp >= 0 ? "+" : "−"}${Math.abs(pp).toLocaleString("es-ES", { maximumFractionDigits: 2 })} puntos`, from: prev.label };
  }
  const pct = (last.value / prev.value - 1) * 100;
  return { text: `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`, from: prev.label };
}

type Range = "5" | "10" | "all";

function useIndicator(ind: Indicator, clients: { ine: IneClient; eurostat: EurostatClient }) {
  const [state, setState] = useState<{ kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: IndicatorData }>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    loadIndicator(ind, clients)
      .then((data) => setState(data.points.length ? { kind: "ready", data } : { kind: "error", message: "La fuente no ha devuelto datos para este indicador." }))
      .catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : "No se han podido cargar los datos." }));
  }, [ind, clients]);
  useEffect(load, [load]);
  return { state, retry: load };
}

/** Valor de la UE-27 del mismo año, si el indicador lo admite. Un fallo no bloquea el panel. */
function useEuReference(ind: Indicator, lastDate: string | null, eurostat: EurostatClient) {
  const [ref, setRef] = useState<EuReference | null>(null);
  useEffect(() => {
    if (!lastDate || ind.source !== "eurostat" || !ind.euComparison) return;
    let active = true;
    loadEuReference(ind, lastDate, eurostat)
      .then((r) => active && setRef(r))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ind, lastDate, eurostat]);
  return ref;
}

function IndicatorPanel({ ind, range, clients, compact = false }: { ind: Indicator; range: Range; clients: { ine: IneClient; eurostat: EurostatClient }; compact?: boolean }) {
  const { state, retry } = useIndicator(ind, clients);
  const eu = useEuReference(ind, state.kind === "ready" ? (state.data.points.at(-1)?.date ?? null) : null, clients.eurostat);
  const fmt = (v: number) => formatIndicatorValue(ind, v);

  if (state.kind === "loading")
    return (
      <GlassCard aria-busy="true">
        <h2 className="text-2xl font-semibold">{ind.title}</h2>
        <p className="mt-2">Cargando datos de {SOURCE_NAME[ind.source]}…</p>
      </GlassCard>
    );
  if (state.kind === "error")
    return (
      <GlassCard>
        <h2 className="text-2xl font-semibold">{ind.title}</h2>
        <p role="alert" className="mt-2 font-semibold text-tone-negative">{state.message}</p>
        <Button variant="secondary" onClick={retry} className="mt-3">
          <RefreshCw aria-hidden="true" /> Reintentar
        </Button>
      </GlassCard>
    );

  const { data } = state;
  const steps = STEPS_PER_YEAR[ind.frequency];
  const visible = range === "all" ? data.points : data.points.slice(-Number(range) * steps - 1);
  const last = data.points.at(-1)!;
  const yoy = yearOnYear(data);
  const terms = SOURCE_TERMS[data.source];
  const provisionalCount = visible.filter((p) => p.provisional).length;

  return (
    <GlassCard>
      <p className="text-sm font-semibold text-muted">{ind.topic}</p>
      <h2 className="text-2xl font-semibold">{ind.title}</h2>
      <p className="mt-1 max-w-3xl">{ind.description}</p>

      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <p className="text-sm font-semibold text-muted">Último dato · {last.label}{last.provisional ? " (provisional)" : ""}</p>
          <p className="font-serif text-4xl font-semibold">{fmt(last.value)}</p>
        </div>
        {yoy && (
          <p>
            <strong>{yoy.text}</strong> <span className="text-muted">respecto a {yoy.from}</span>
          </p>
        )}
        {eu && (
          <p>
            Media de la Unión Europea (27 países) en {eu.label}
            {eu.provisional ? " (provisional)" : ""}: <strong>{fmt(eu.value)}</strong>
          </p>
        )}
      </div>

      <LineChart className="mt-4" points={visible} title={`${ind.title} (${ind.unit})`} formatValue={fmt} />
      {provisionalCount > 0 && (
        <p className="mt-1 text-sm text-muted">El tramo discontinuo y el punto hueco son datos provisionales o de avance: pueden revisarse.</p>
      )}

      {!compact && (
        <>
          <details className="mt-4">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline">Ver los datos en una tabla</summary>
            <div className="mt-2 max-h-80 overflow-auto rounded-xl border border-border">
              <table className="w-full text-left">
                <caption className="sr-only">{ind.title}: valores por periodo</caption>
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    <th scope="col" className="px-3 py-2">Periodo</th>
                    <th scope="col" className="px-3 py-2 text-right">Valor ({ind.unit})</th>
                  </tr>
                </thead>
                <tbody>
                  {[...visible].reverse().map((p) => (
                    <tr key={p.date} className="border-t border-border">
                      <td className="px-3 py-1.5">{p.label}{p.provisional ? " (provisional)" : ""}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{fmt(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <section className="mt-4">
            <h3 className="font-semibold">Cómo leer este dato</h3>
            <ul className="mt-2 flex flex-col gap-1.5">
              {ind.notes.map((n) => (
                <li key={n} className="flex gap-2">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                  {n}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline font-semibold">Fuente: </dt>
          <dd className="inline">{data.source === "ine" ? terms.derivedAttribution : terms.attribution} ({data.source === "ine" ? `serie ${ind.source === "ine" ? ind.seriesCode : ""}` : `conjunto ${ind.source === "eurostat" ? ind.datasetCode : ""}`})</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Unidad: </dt>
          <dd className="inline">{ind.unit}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Periodicidad: </dt>
          <dd className="inline">{FREQ_LABEL[ind.frequency]}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Periodo: </dt>
          <dd className="inline">{data.points[0]!.label} – {last.label}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">{data.sourceUpdated ? "Actualizado por la fuente: " : "Consultado: "}</dt>
          <dd className="inline">
            {new Date(data.sourceUpdated ?? data.retrievedAt).toLocaleDateString("es-ES", { dateStyle: "long" })}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Enlace</dt>
          <dd>
            <a href={ind.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline">
              Ver en {SOURCE_NAME[ind.source]} <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only">(se abre en una ventana nueva)</span>
            </a>
          </dd>
        </div>
      </dl>
    </GlassCard>
  );
}

function Radio<V extends string>({ name, value, current, onChange, children, className }: { name: string; value: V; current: V; onChange: (v: V) => void; children: ReactNode; className?: string }) {
  return (
    <label
      className={cn(
        "cursor-pointer rounded-xl border-2 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        value === current ? "border-foreground bg-surface" : "border-border-strong/50 hover:border-border-strong",
        className,
      )}
    >
      <input type="radio" name={name} value={value} checked={value === current} onChange={() => onChange(value)} className="sr-only" />
      {children}
    </label>
  );
}

export function DataScreen({ clients }: { clients?: { ine: IneClient; eurostat: EurostatClient } }) {
  const sources = useSources();
  const c = useMemo(() => clients ?? { ine: sources.ine, eurostat: sources.eurostat }, [clients, sources]);
  const [selected, setSelected] = useState(INDICATORS[0]!.id);
  const [compare, setCompare] = useState<string>("");
  const [range, setRange] = useState<Range>("10");
  const groupName = useId();
  const rangeName = useId();
  const compareId = useId();
  const ind = INDICATORS.find((i) => i.id === selected)!;
  const other = INDICATORS.find((i) => i.id === compare && i.id !== selected);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="datos" />

      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Auditoría estadística</h2>
          <p className="mt-1 text-muted">Salarios reales frente a nominales, gráficos con el eje recortado y porcentajes frente a puntos.</p>
        </div>
        <ButtonLink href="/auditoria-estadistica" variant="secondary">Abrir las herramientas</ButtonLink>
      </GlassCard>

      <fieldset>
        <legend className="mb-3 text-lg font-semibold">Elige un indicador</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INDICATORS.map((i) => (
            <Radio key={i.id} name={groupName} value={i.id} current={selected} onChange={setSelected} className="p-4">
              <span className="block text-sm font-semibold text-muted">{i.topic} · {SOURCE_NAME[i.source]}</span>
              <span className="block font-serif text-lg font-semibold">{i.title}</span>
              <span className="block text-sm text-muted">{i.unit}</span>
            </Radio>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end gap-6">
        <fieldset>
          <legend className="mb-2 font-semibold">Periodo</legend>
          <div className="glass inline-flex gap-1 rounded-2xl p-1">
            {(
              [
                ["5", "5 años"],
                ["10", "10 años"],
                ["all", "Todo"],
              ] as const
            ).map(([v, label]) => (
              <Radio
                key={v}
                name={rangeName}
                value={v}
                current={range}
                onChange={setRange}
                className={cn("inline-flex min-h-11 items-center border-0 px-4 font-semibold", range === v && "bg-primary! text-primary-foreground")}
              >
                {label}
              </Radio>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={compareId} className="font-semibold">Comparar con</label>
          <select
            id={compareId}
            value={compare}
            onChange={(e) => setCompare(e.target.value)}
            className="min-h-11 rounded-xl border border-border-strong bg-background-raised/80 px-3"
          >
            <option value="">Ninguno</option>
            {INDICATORS.filter((i) => i.id !== selected).map((i) => (
              <option key={i.id} value={i.id}>{i.title}</option>
            ))}
          </select>
        </div>
      </div>

      <IndicatorPanel key={`${ind.id}`} ind={ind} range={range} clients={c} />
      {other && (
        <>
          <p className="text-muted">
            Cada indicador tiene su propio gráfico y su propia escala: no se superponen en un mismo eje porque miden cosas distintas.
          </p>
          <IndicatorPanel key={`cmp-${other.id}`} ind={other} range={range} clients={c} compact />
        </>
      )}

      <GlassCard>
        <h2 className="text-xl font-semibold">Próximos temas</h2>
        <p className="mt-1 text-muted">Se añadirán cuando estén conectadas sus fuentes oficiales. No se muestran datos hasta entonces.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {PENDING_TOPICS.map((t) => (
            <li key={t} className="rounded-full border border-border-strong px-3 py-1 text-sm font-semibold">{t}</li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}

import { IneClient, SOURCE_TERMS, type IneSeriesData } from "@veritas/source-connectors";
import {
  availableYears,
  axisDistortion,
  compareRates,
  realChange,
  startYearSensitivity,
  StatsInputError,
  type AxisResult,
  type Observation,
} from "@veritas/stats-audit";
import { CircleCheck, Info, RefreshCw, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import { cn } from "../lib/cn";
import { useSources } from "../lib/sources";
import { CASE_FD_ANCHOR, FijosDiscontinuosCase } from "./case-fijos-discontinuos";

/** Índice general nacional del IPC (INE, base 2025), serie mensual desde enero de 2002. */
export const CPI_SERIES = "IPC290751";
const CPI_URL = "https://www.ine.es/jaxiT3/Tabla.htm?t=24077";

const nf1 = (x: number) => x.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const eur = (x: number) => x.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
const monthName = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" });

/** Convierte lo que escribe la persona («1.200,50», «1200.5») en número. */
export function parseSpanishNumber(raw: string): number | null {
  const s = raw.trim().replace(/\s|€|%/g, "");
  if (!s) return null;
  let normalized: string;
  if (s.includes(",")) normalized = s.replace(/\./g, "").replace(",", "."); // 1.234,5 → 1234.5
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) normalized = s.replace(/\./g, ""); // 1.500 → 1500 (miles)
  else normalized = s; // 1200.5 → decimal con punto
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function NumberField({ label, value, onChange, suffix, hint }: { label: string; value: string; onChange: (v: string) => void; suffix?: string; hint?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-h` : undefined}
          className="min-h-12 w-full rounded-xl border border-border-strong bg-background-raised/80 px-4 text-lg"
        />
        {suffix && <span aria-hidden="true" className="font-semibold">{suffix}</span>}
      </div>
      {hint && <p id={`${id}-h`} className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="min-h-12 rounded-xl border border-border-strong bg-background-raised/80 px-3 text-lg">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Notice({ tone, children }: { tone: "warning" | "info"; children: ReactNode }) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <p className={cn("flex gap-2", tone === "warning" && "font-semibold text-tone-warning")}>
      <Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold">{value}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Herramienta 1: nominal frente a real
// ---------------------------------------------------------------------------------------------
type CpiState = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; series: IneSeriesData; observations: Observation[] };

function useCpi(client: IneClient) {
  const [state, setState] = useState<CpiState>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    client
      .getSeriesData(CPI_SERIES, { from: "2002-01-01" })
      .then((series) => setState({ kind: "ready", series, observations: series.points.map((p) => ({ date: p.date, value: p.value })) }))
      .catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : "No se han podido cargar los datos del INE." }));
  }, [client]);
  useEffect(load, [load]);
  return { state, retry: load };
}

function RealChangeTool({ client }: { client: IneClient }) {
  const { state, retry } = useCpi(client);
  const years = useMemo(() => (state.kind === "ready" ? availableYears(state.observations) : []), [state]);
  const [amountFrom, setAmountFrom] = useState("1.500");
  const [amountTo, setAmountTo] = useState("1.800");
  const [yearFrom, setYearFrom] = useState("2018");
  const [yearTo, setYearTo] = useState("2025");

  let body: ReactNode;
  if (state.kind === "loading") body = <p aria-busy="true">Cargando el IPC del INE…</p>;
  else if (state.kind === "error")
    body = (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="font-semibold text-tone-negative">{state.message}</p>
        <Button variant="secondary" onClick={retry}>
          <RefreshCw aria-hidden="true" /> Reintentar
        </Button>
      </div>
    );
  else {
    const a = parseSpanishNumber(amountFrom);
    const b = parseSpanishNumber(amountTo);
    let result: ReactNode;
    if (a === null || b === null) result = <p role="alert" className="font-semibold text-tone-negative">Escribe las dos cantidades como números, por ejemplo 1.500 o 1500,50.</p>;
    else {
      try {
        const input = { amountFrom: a, amountTo: b, yearFrom: Number(yearFrom), yearTo: Number(yearTo), priceIndex: state.observations };
        const r = realChange(input);
        const sens = startYearSensitivity(input);
        result = (
          <div className="flex flex-col gap-4" aria-live="polite">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Cambio en euros" value={`${r.nominalChangePercent >= 0 ? "+" : ""}${nf1(r.nominalChangePercent)} %`} sub="Lo que dice la cifra «a secas»" />
              <Stat label="Subida de precios" value={`${r.priceChangePercent >= 0 ? "+" : ""}${nf1(r.priceChangePercent)} %`} sub={`IPC medio ${r.priceFrom.year} → ${r.priceTo.year}`} />
              <Stat label="Poder adquisitivo" value={`${r.realChangePercent >= 0 ? "+" : ""}${nf1(r.realChangePercent)} %`} sub="Descontada la inflación" />
            </div>
            <p className="flex gap-2 text-lg">
              {r.verdict === "gains" ? (
                <CircleCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-tone-positive" />
              ) : r.verdict === "losses" ? (
                <TriangleAlert aria-hidden="true" className="mt-1 size-6 shrink-0 text-tone-warning" />
              ) : (
                <Info aria-hidden="true" className="mt-1 size-6 shrink-0" />
              )}
              <span>{r.summary}</span>
            </p>
            {r.warnings.map((w) => (
              <Notice key={w.code + w.message} tone="warning">{w.message}</Notice>
            ))}
            {sens.warning && <Notice tone="warning">{sens.warning.message}</Notice>}
            {sens.alternatives.length > 1 && (
              <details>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline">Ver qué pasa si se empieza en otro año</summary>
                <table className="mt-2 w-full max-w-md text-left">
                  <caption className="sr-only">Subida de precios hasta {yearTo} según el año de inicio</caption>
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="py-2">Año de inicio</th>
                      <th scope="col" className="py-2 text-right">Subida de precios hasta {yearTo}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sens.alternatives.map((alt) => (
                      <tr key={alt.yearFrom} className={cn("border-b border-border", String(alt.yearFrom) === yearFrom && "font-bold")}>
                        <td className="py-2">{alt.yearFrom}{String(alt.yearFrom) === yearFrom ? " (elegido)" : ""}</td>
                        <td className="py-2 text-right tabular-nums">{nf1(alt.priceChangePercent)} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </div>
        );
      } catch (e) {
        result = <p role="alert" className="font-semibold text-tone-negative">{e instanceof StatsInputError ? e.message : "No se ha podido calcular."}</p>;
      }
    }
    const last = state.series.points.at(-1);
    body = (
      <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Cantidad inicial" value={amountFrom} onChange={setAmountFrom} suffix="€" hint="Un salario, una pensión, un precio…" />
          <SelectField label="Año inicial" value={yearFrom} onChange={setYearFrom} options={years.map((y) => ({ value: String(y), label: String(y) }))} />
          <NumberField label="Cantidad final" value={amountTo} onChange={setAmountTo} suffix="€" />
          <SelectField label="Año final" value={yearTo} onChange={setYearTo} options={years.map((y) => ({ value: String(y), label: String(y) }))} />
        </div>
        {result}
        <p className="text-sm text-muted">
          {SOURCE_TERMS.ine.derivedAttribution} — serie {state.series.code}, «{state.series.name}» (índice general nacional, base 2025). Último dato:{" "}
          {last ? monthName(last.date) : "—"}.{" "}
          <a href={CPI_URL} target="_blank" rel="noopener noreferrer" className="underline">
            Ver la tabla en el INE<span className="sr-only"> (se abre en una ventana nueva)</span>
          </a>
          . Se comparan medias anuales del índice.
        </p>
      </div>
    );
  }

  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">¿Han subido de verdad?</h2>
      <p className="mt-2 max-w-3xl text-muted">
        Una subida en euros no significa que se pueda comprar más: depende de cuánto hayan subido los precios. Esta herramienta
        descuenta la inflación con el IPC oficial del INE.
      </p>
      <div className="mt-5">{body}</div>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------------------------
// Herramienta 2: eje truncado
// ---------------------------------------------------------------------------------------------
const CHART_W = 220;
const CHART_H = 160;
const BAR_W = 56;

/** Dos barras dibujadas con un eje que empieza en `axisStart`. Marcas finas y etiquetas directas. */
function MiniBars({ title, a, b, axisStart }: { title: string; a: number; b: number; axisStart: number }) {
  const max = Math.max(a, b);
  const top = max + (max - axisStart) * 0.12;
  const y = (v: number) => CHART_H - ((v - axisStart) / (top - axisStart)) * CHART_H;
  const bars = [
    { label: "Antes", v: a, x: 40 },
    { label: "Después", v: b, x: 124 },
  ];
  return (
    <figure className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H + 44}`}
        role="img"
        aria-label={`${title}: «Antes» ${nf1(a)} y «Después» ${nf1(b)}, con el eje empezando en ${nf1(axisStart)}.`}
        className="w-full max-w-[16rem]"
      >
        {bars.map((bar) => (
          <g key={bar.label}>
            <title>{`${bar.label}: ${nf1(bar.v)}`}</title>
            <path
              d={`M${bar.x},${CHART_H} V${y(bar.v) + 4} q0,-4 4,-4 h${BAR_W - 8} q4,0 4,4 V${CHART_H} Z`}
              fill="currentColor"
              className="text-primary"
            />
            <text x={bar.x + BAR_W / 2} y={y(bar.v) - 6} textAnchor="middle" className="fill-current text-[12px] font-semibold">
              {nf1(bar.v)}
            </text>
            <text x={bar.x + BAR_W / 2} y={CHART_H + 18} textAnchor="middle" className="fill-current text-[12px]">
              {bar.label}
            </text>
          </g>
        ))}
        <line x1="24" x2={CHART_W - 8} y1={CHART_H} y2={CHART_H} stroke="currentColor" strokeOpacity="0.5" />
        <text x="22" y={CHART_H + 4} textAnchor="end" className="fill-current text-[11px]">
          {nf1(axisStart)}
        </text>
        <text x={CHART_W / 2} y={CHART_H + 38} textAnchor="middle" className="fill-current text-[11px] opacity-80">
          El eje empieza en {nf1(axisStart)}
        </text>
      </svg>
      <figcaption className="mt-1 text-center font-semibold">{title}</figcaption>
    </figure>
  );
}

function AxisTool() {
  const [chart, setChart] = useState<"bars" | "line">("bars");
  const [a, setA] = useState("100");
  const [b, setB] = useState("110");
  const [axis, setAxis] = useState("90");
  const va = parseSpanishNumber(a);
  const vb = parseSpanishNumber(b);
  const vx = parseSpanishNumber(axis);

  let result: ReactNode = null;
  let r: AxisResult | null = null;
  if (va === null || vb === null || vx === null) result = <p role="alert" className="font-semibold text-tone-negative">Escribe los tres valores como números.</p>;
  else {
    try {
      r = axisDistortion({ chart, valueFrom: va, valueTo: vb, axisStart: vx });
    } catch (e) {
      result = <p role="alert" className="font-semibold text-tone-negative">{e instanceof StatsInputError ? e.message : "No se ha podido calcular."}</p>;
    }
  }

  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">¿Engaña este gráfico?</h2>
      <p className="mt-2 max-w-3xl text-muted">
        Cuando el eje vertical no empieza en cero, una diferencia pequeña puede parecer enorme. Copia los valores y el inicio del
        eje del gráfico que has visto.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label="Tipo de gráfico"
          value={chart}
          onChange={(v) => setChart(v as "bars" | "line")}
          options={[
            { value: "bars", label: "Barras" },
            { value: "line", label: "Líneas" },
          ]}
        />
        <NumberField label="Valor inicial" value={a} onChange={setA} />
        <NumberField label="Valor final" value={b} onChange={setB} />
        <NumberField label="El eje empieza en" value={axis} onChange={setAxis} />
      </div>
      <div className="mt-5" aria-live="polite">
        {result}
        {r && va !== null && vb !== null && vx !== null && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Cambio real" value={`${nf1(r.actualChangePercent)} %`} />
              <Stat label="Cambio aparente" value={`${nf1(r.visualChangePercent)} %`} sub="Diferencia de altura dibujada" />
              <Stat label="Exageración" value={r.lieFactor === null ? "—" : `× ${nf1(r.lieFactor)}`} sub="1 = fiel a los datos" />
            </div>
            <Notice tone={r.material ? "warning" : "info"}>{r.explanation}</Notice>
            {chart === "bars" && vx > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <MiniBars title="Como se ve en el gráfico" a={va} b={vb} axisStart={vx} />
                <MiniBars title="Con el eje desde cero" a={va} b={vb} axisStart={0} />
              </div>
            )}
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-muted">
        Un eje recortado no prueba por sí solo una manipulación: en gráficos de líneas es habitual. Lo importante es si cambia la
        impresión que se lleva quien lo mira.
      </p>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------------------------
// Herramienta 3: porcentaje o puntos
// ---------------------------------------------------------------------------------------------
function RatesTool() {
  const [from, setFrom] = useState("10");
  const [to, setTo] = useState("12");
  const a = parseSpanishNumber(from);
  const b = parseSpanishNumber(to);
  const r = a !== null && b !== null ? compareRates(a, b) : null;
  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">¿Porcentaje o puntos?</h2>
      <p className="mt-2 max-w-3xl text-muted">
        Si el paro pasa del 10 % al 12 %, ¿ha subido un 2 % o un 20 %? Las dos cifras se usan, pero significan cosas distintas.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <NumberField label="Tasa inicial" value={from} onChange={setFrom} suffix="%" />
        <NumberField label="Tasa final" value={to} onChange={setTo} suffix="%" />
      </div>
      <div className="mt-5" aria-live="polite">
        {r ? (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Stat label="Diferencia en puntos" value={`${r.points >= 0 ? "+" : ""}${r.points.toLocaleString("es-ES")} p. p.`} />
              <Stat label="Variación relativa" value={r.relativePercent === null ? "—" : `${r.relativePercent >= 0 ? "+" : ""}${nf1(r.relativePercent)} %`} />
            </div>
            <p>{r.explanation}</p>
          </div>
        ) : (
          <p role="alert" className="font-semibold text-tone-negative">Escribe las dos tasas como números.</p>
        )}
      </div>
    </GlassCard>
  );
}

export function AuditScreen({ ineClient }: { ineClient?: IneClient }) {
  const sources = useSources();
  const client = ineClient ?? sources.ine;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="auditoria" />
      <p className="max-w-3xl">
        Muchas manipulaciones no usan datos falsos, sino datos reales mal presentados. Estas herramientas hacen los cálculos con
        fórmulas exactas y fuentes oficiales; no usan inteligencia artificial.
      </p>
      <p>
        <a href={`#${CASE_FD_ANCHOR}`} className="font-semibold underline">
          Caso de estudio: ¿baja el paro por los fijos discontinuos?
        </a>
      </p>
      <RealChangeTool client={client} />
      <AxisTool />
      <RatesTool />
      <FijosDiscontinuosCase client={client} />
    </div>
  );
}

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "../lib/cn";

export interface ChartPoint {
  label: string;
  value: number;
  provisional?: boolean;
}

/** Marcas de eje «redondas» (1, 2, 2,5, 5 × 10ⁿ). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) return [min];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

const W = 720;
const H = 280;
const PAD = { top: 16, right: 64, bottom: 36, left: 64 };

/**
 * Gráfico de líneas de una sola serie (sin leyenda: el título la nombra).
 * - Línea de 2 px, rejilla discreta, valor final etiquetado.
 * - Al pasar el ratón: línea vertical que se ajusta al punto más cercano y una etiqueta con el valor.
 * - Con teclado: el gráfico recibe el foco y las flechas recorren los puntos (Inicio/Fin también).
 * - Los datos provisionales se dibujan con trazo discontinuo y marcador hueco.
 * - La tabla con todos los valores la aporta el componente que lo usa.
 */
export function LineChart({
  points,
  title,
  formatValue,
  className,
}: {
  points: ChartPoint[];
  title: string;
  formatValue: (v: number) => string;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const descId = useId();

  const geo = useMemo(() => {
    const values = points.map((p) => p.value);
    const ticks = niceTicks(Math.min(...values), Math.max(...values));
    const lo = Math.min(ticks[0]!, ...values);
    const hi = Math.max(ticks[ticks.length - 1]!, ...values);
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo || 1)) * innerH;
    const firstProvisional = points.findIndex((p) => p.provisional);
    const solidEnd = firstProvisional === -1 ? points.length - 1 : Math.max(firstProvisional - 1, 0);
    const path = (from: number, to: number) =>
      points
        .slice(from, to + 1)
        .map((p, k) => `${k === 0 ? "M" : "L"}${x(from + k).toFixed(1)},${y(p.value).toFixed(1)}`)
        .join(" ");
    // Etiquetas del eje horizontal: unas 6, repartidas.
    const every = Math.max(1, Math.ceil(points.length / 6));
    const xLabels = points.map((p, i) => ({ i, label: p.label })).filter(({ i }) => i % every === 0 || i === points.length - 1);
    return {
      ticks: ticks.filter((t) => t >= lo && t <= hi),
      x,
      y,
      solid: path(0, solidEnd),
      dashed: firstProvisional > 0 ? path(firstProvisional - 1, points.length - 1) : firstProvisional === 0 ? path(0, points.length - 1) : "",
      xLabels: xLabels.filter((l, k) => k === xLabels.length - 1 || xLabels[xLabels.length - 1]!.i - l.i >= every * 0.6),
    };
  }, [points]);

  if (points.length === 0) return null;
  const last = points[points.length - 1]!;
  const first = points[0]!;
  const shown = active ?? null;

  function pickFromPointer(e: PointerEvent<SVGSVGElement>) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let dist = Infinity;
    points.forEach((_, i) => {
      const d = Math.abs(geo.x(i) - px);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setActive(best);
  }

  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    const cur = active ?? points.length - 1;
    const next =
      e.key === "ArrowLeft" ? Math.max(0, cur - 1) : e.key === "ArrowRight" ? Math.min(points.length - 1, cur + 1) : e.key === "Home" ? 0 : e.key === "End" ? points.length - 1 : null;
    if (next !== null) {
      e.preventDefault();
      setActive(next);
    }
  }

  const tip = shown !== null ? points[shown]! : null;
  const tipX = shown !== null ? geo.x(shown) : 0;

  return (
    <div className={cn("relative", className)}>
      <p id={descId} className="sr-only">
        {title}: de {formatValue(first.value)} en {first.label} a {formatValue(last.value)} en {last.label}. Usa las flechas izquierda y derecha para
        recorrer los valores, o consulta la tabla de datos.
      </p>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={title}
        aria-describedby={descId}
        tabIndex={0}
        onPointerMove={pickFromPointer}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="w-full touch-pan-y rounded-xl text-foreground focus-visible:outline-3 focus-visible:outline-ring"
      >
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={geo.y(t)} y2={geo.y(t)} stroke="var(--v-border-subtle)" strokeWidth="1" />
            <text x={PAD.left - 8} y={geo.y(t) + 4} textAnchor="end" className="fill-current text-[12px] opacity-75">
              {formatValue(t)}
            </text>
          </g>
        ))}
        {geo.xLabels.map(({ i, label }) => (
          <text key={i} x={geo.x(i)} y={H - 10} textAnchor="middle" className="fill-current text-[12px] opacity-75">
            {label}
          </text>
        ))}
        <path d={geo.solid} fill="none" stroke="var(--v-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {geo.dashed && <path d={geo.dashed} fill="none" stroke="var(--v-primary)" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />}
        {/* Valor final etiquetado junto al extremo de la línea */}
        <circle
          cx={geo.x(points.length - 1)}
          cy={geo.y(last.value)}
          r="4.5"
          fill={last.provisional ? "var(--v-surface)" : "var(--v-primary)"}
          stroke="var(--v-primary)"
          strokeWidth="2"
        />
        <text x={geo.x(points.length - 1) + 8} y={geo.y(last.value) + 4} className="fill-current text-[12px] font-semibold">
          {formatValue(last.value)}
        </text>
        {tip && (
          <g pointerEvents="none">
            <line x1={tipX} x2={tipX} y1={PAD.top} y2={H - PAD.bottom} stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" />
            <circle cx={tipX} cy={geo.y(tip.value)} r="5" fill={tip.provisional ? "var(--v-surface)" : "var(--v-primary)"} stroke="var(--v-surface)" strokeWidth="2" />
            <circle cx={tipX} cy={geo.y(tip.value)} r="5" fill="none" stroke="var(--v-primary)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {tip && (
        <div
          role="status"
          aria-live="polite"
          className="glass-strong pointer-events-none absolute top-2 rounded-lg px-3 py-2 text-sm"
          style={{ left: `clamp(0px, calc(${(tipX / W) * 100}% - 4.5rem), calc(100% - 9rem))` }}
        >
          <strong className="block text-base">{formatValue(tip.value)}</strong>
          <span className="text-muted">
            {tip.label}
            {tip.provisional ? " · provisional" : ""}
          </span>
        </div>
      )}
    </div>
  );
}

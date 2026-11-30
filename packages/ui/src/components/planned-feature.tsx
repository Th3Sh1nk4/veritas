import { Hammer } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { GlassCard } from "./card";

/**
 * Aviso honesto de funcionalidad en desarrollo.
 * Regla del proyecto: ninguna pantalla vacía se presenta como terminada.
 */
export function PlannedFeature({
  title,
  phase,
  items,
  children,
  className,
}: {
  title: string;
  phase: number;
  items?: readonly string[];
  children?: ReactNode;
  className?: string;
}) {
  return (
    <GlassCard className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1 text-sm font-semibold">
          <Hammer aria-hidden="true" className="size-4" />
          En desarrollo · Fase {phase}
        </span>
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      {children}
      {items && items.length > 0 && (
        <div>
          <p className="mb-2 font-semibold">Qué encontrarás aquí:</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-sm text-muted">
        Todavía no está disponible. No se muestran datos de ejemplo para no confundirlos con información real.
      </p>
    </GlassCard>
  );
}

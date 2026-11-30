import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

/** Tarjeta de cristal con profundidad: la superficie base de la interfaz. */
export function GlassCard({
  className,
  strong = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { strong?: boolean }) {
  return <div className={cn(strong ? "glass-strong" : "glass", "rounded-2xl p-6", className)} {...props} />;
}

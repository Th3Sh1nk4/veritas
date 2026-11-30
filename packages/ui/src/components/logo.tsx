import { BRAND } from "@veritas/shared";
import { cn } from "../lib/cn";

/**
 * Símbolo de VERITAS: una «V» bajo una línea de equilibrio dorada.
 * La V evoca a la vez la inicial y una marca de comprobación; la línea, una balanza nivelada.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={cn("size-10", className)}>
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2" />
      <path d="M16 13.5h16" stroke="var(--v-accent)" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M13.5 19 24 36l10.5-17"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, showMotto = false }: { className?: string; showMotto?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-serif text-xl font-semibold tracking-[0.18em]">{BRAND.name}</span>
        {showMotto && <span className="mt-1 text-xs text-muted">{BRAND.motto}</span>}
      </span>
    </span>
  );
}

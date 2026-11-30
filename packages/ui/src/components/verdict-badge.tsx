import { VERDICT_INFO, type Verdict, type VerdictInfo } from "@veritas/shared";
import { VERDICT_ICONS } from "../lib/icons";
import { cn } from "../lib/cn";

const TONE_CLASSES: Record<VerdictInfo["tone"], string> = {
  positive: "text-tone-positive bg-tone-positive/14 border-tone-positive/40",
  negative: "text-tone-negative bg-tone-negative/14 border-tone-negative/40",
  warning: "text-tone-warning bg-tone-warning/14 border-tone-warning/40",
  partial: "text-tone-partial bg-tone-partial/14 border-tone-partial/40",
  context: "text-tone-context bg-tone-context/14 border-tone-context/40",
  neutral: "text-tone-neutral bg-tone-neutral/14 border-tone-neutral/40",
  dated: "text-tone-dated bg-tone-dated/14 border-tone-dated/40",
};

/**
 * Insignia de veredicto. Siempre combina icono + etiqueta escrita + color:
 * nunca depende solo del color (WCAG 1.4.1).
 */
export function VerdictBadge({
  verdict,
  showExplanation = false,
  className,
}: {
  verdict: Verdict;
  showExplanation?: boolean;
  className?: string;
}) {
  const info = VERDICT_INFO[verdict];
  const Icon = VERDICT_ICONS[info.icon];
  return (
    <span className={cn("inline-flex flex-col gap-1", className)}>
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold",
          TONE_CLASSES[info.tone],
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
        {info.label}
      </span>
      {showExplanation && <span className="text-sm text-muted">{info.plain}</span>}
    </span>
  );
}

import {
  VerificationInputSchema,
  detectVerificationInput,
  type VerificationInput,
} from "@veritas/validation";
import { Link as LinkIcon, SearchCheck } from "lucide-react";
import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "../lib/cn";
import { Button } from "./button";

export interface SearchBoxProps {
  onSubmit: (input: VerificationInput, raw: string) => void;
  defaultValue?: string;
  label?: string;
  size?: "hero" | "compact";
  className?: string;
}

/**
 * Buscador central. Acepta texto o un enlace; valida antes de enviar y muestra errores
 * comprensibles asociados al campo (aria-describedby).
 * Intro envía; Mayús + Intro añade una línea nueva.
 */
export function SearchBox({
  onSubmit,
  defaultValue = "",
  label = "¿Qué quieres comprobar?",
  size = "hero",
  className,
}: SearchBoxProps) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const detected = value.trim() ? detectVerificationInput(value).kind : null;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const parsed = VerificationInputSchema.safeParse(detectVerificationInput(value));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa lo que has escrito.");
      return;
    }
    setError(null);
    onSubmit(parsed.data, value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form role="search" onSubmit={submit} className={cn("w-full", className)} noValidate>
      <label htmlFor={id} className={cn("block font-semibold", size === "hero" ? "mb-3 text-lg" : "mb-2")}>
        {label}
      </label>
      <div
        className={cn(
          "glass-strong flex flex-col gap-3 rounded-2xl p-3 transition-shadow focus-within:shadow-raised sm:flex-row sm:items-end",
          error && "border-tone-negative!",
        )}
      >
        <textarea
          id={id}
          name="q"
          value={value}
          rows={size === "hero" ? 2 : 1}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={onKeyDown}
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
          aria-invalid={error ? true : undefined}
          placeholder="Escribe una afirmación o pega un enlace"
          className={cn(
            "field-sizing-content max-h-60 min-h-12 w-full flex-1 resize-none rounded-xl border border-border-strong bg-background-raised/80 px-4 py-3 text-foreground placeholder:text-muted",
            size === "hero" ? "text-lg" : "text-base",
          )}
        />
        <Button type="submit" size="lg" className="shrink-0">
          <SearchCheck aria-hidden="true" />
          Verificar
        </Button>
      </div>
      <div className="mt-2 flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {error ? (
          <p id={errorId} role="alert" className="font-semibold text-tone-negative">
            {error}
          </p>
        ) : null}
        <p id={hintId} className="text-muted">
          {detected === "url" ? (
            <span className="inline-flex items-center gap-1.5">
              <LinkIcon aria-hidden="true" className="size-4" /> Se analizará como enlace.
            </span>
          ) : (
            "Pulsa Intro para verificar. Mayúsculas + Intro añade una línea."
          )}
        </p>
      </div>
    </form>
  );
}

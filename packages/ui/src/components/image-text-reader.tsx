import { SearchCheck } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Recognizer } from "../lib/ocr";
import { Button } from "./button";
import { GlassCard } from "./card";

/** Por debajo de esta confianza media de Tesseract se avisa de que la lectura es poco fiable. */
export const LOW_CONFIDENCE = 60;
const MAX_TEXT = 20_000;

type State = { kind: "reading"; percent: number } | { kind: "done"; text: string; confidence: number } | { kind: "error" };

/**
 * Lee el texto de una imagen en el propio dispositivo y deja revisarlo antes de verificarlo.
 * El texto reconocido es editable: la lectura automática puede equivocarse.
 */
export function ImageTextReader({ image, recognize, onVerify }: { image: Blob; recognize: Recognizer; onVerify: (text: string) => void }) {
  const [state, setState] = useState<State>({ kind: "reading", percent: 0 });
  const [text, setText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const textareaId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    setState({ kind: "reading", percent: 0 });
    recognize(image, (percent) => active && setState({ kind: "reading", percent }))
      .then((r) => {
        if (!active) return;
        setText(r.text.slice(0, MAX_TEXT));
        setState({ kind: "done", text: r.text, confidence: r.confidence });
      })
      .catch(() => active && setState({ kind: "error" }));
    return () => {
      active = false;
    };
  }, [image, recognize, attempt]);

  useEffect(() => {
    if (state.kind === "done") headingRef.current?.focus();
  }, [state.kind]);

  if (state.kind === "reading")
    return (
      <GlassCard className="mt-6" aria-busy="true">
        <h2 className="text-xl font-semibold">Leyendo el texto de la imagen</h2>
        <p role="status" className="mt-2">
          Se está leyendo en tu dispositivo, sin subir la imagen a ningún sitio{state.percent > 0 ? `: ${state.percent} %` : "…"}
        </p>
        <progress className="mt-3 w-full max-w-md accent-primary" max={100} value={state.percent} aria-label="Progreso de la lectura" />
      </GlassCard>
    );

  if (state.kind === "error")
    return (
      <GlassCard className="mt-6">
        <h2 className="text-xl font-semibold">No se ha podido leer la imagen</h2>
        <p role="alert" className="mt-2">
          El lector de texto no ha podido abrir esta imagen. Prueba con una captura en PNG o JPEG, o copia el texto a mano.
        </p>
        <Button variant="secondary" className="mt-3" onClick={() => setAttempt((n) => n + 1)}>
          Reintentar
        </Button>
      </GlassCard>
    );

  const empty = state.text.trim() === "";
  return (
    <GlassCard className="mt-6">
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        Texto leído en la imagen
      </h2>
      <p role="status" className="mt-2">
        {empty
          ? "No se ha encontrado texto en la imagen. Si lo tiene, puedes escribirlo tú abajo."
          : "Lectura automática hecha en tu dispositivo: la imagen no ha salido de él. Revisa el texto y corrige lo que esté mal antes de verificarlo."}
      </p>
      {!empty && state.confidence < LOW_CONFIDENCE && (
        <p className="mt-2 font-semibold text-tone-negative">
          La lectura es poco fiable (confianza del {state.confidence} %): la imagen puede ser borrosa, pequeña o tener letras decorativas.
          Compara el texto con la imagen con cuidado.
        </p>
      )}
      <label htmlFor={textareaId} className="mt-4 block font-semibold">
        Texto para verificar
      </label>
      <textarea
        id={textareaId}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
        rows={Math.min(14, Math.max(4, text.split("\n").length + 1))}
        className="mt-1 w-full rounded-xl border border-border-strong bg-surface p-3 text-base"
      />
      <p className="mt-2 text-sm text-muted">
        Que un texto aparezca en una captura no demuestra que alguien lo publicara: las capturas se pueden fabricar o recortar. Por eso
        VERITAS busca la fuente original.
      </p>
      <Button size="lg" className="mt-4" disabled={text.trim() === ""} onClick={() => onVerify(text.trim())}>
        <SearchCheck aria-hidden="true" />
        Verificar este texto
      </Button>
    </GlassCard>
  );
}

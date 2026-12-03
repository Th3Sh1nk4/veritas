import { ExternalLink } from "lucide-react";
import { useSyncExternalStore } from "react";
import { conceptById } from "../content/critical-thinking";
import { reflectionForDate, type Reflection } from "../content/reflections";
import { todayInMadrid } from "../screens/news-screen";
import { ButtonLink } from "./button";
import { GlassCard } from "./card";

const noSubscribe = () => () => {};

/** Fecha de hoy en Madrid; en el servidor no hay fecha (evita que el HTML generado se quede en el día de la compilación). */
function useToday(): string | null {
  return useSyncExternalStore(noSubscribe, todayInMadrid, () => null);
}

function Body({ reflection }: { reflection: Reflection }) {
  if (reflection.kind === "cita") {
    return (
      <>
        <figure className="mt-3">
          <blockquote className="font-serif text-xl leading-relaxed">«{reflection.text}»</blockquote>
          <figcaption className="mt-3">
            <span className="font-semibold">{reflection.author}</span>, <cite>{reflection.work}</cite> ({reflection.year}).{" "}
            {reflection.place}.
          </figcaption>
        </figure>
        <p className="mt-2 text-muted">{reflection.context}</p>
        <p className="mt-3 text-sm">
          Comprobada palabra por palabra en:{" "}
          <a
            href={reflection.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 underline"
          >
            {reflection.source.label}
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="sr-only">(se abre en una ventana nueva)</span>
          </a>
        </p>
      </>
    );
  }
  const concept = conceptById(reflection.conceptId);
  return (
    <>
      <p className="mt-3 text-sm font-semibold text-muted">Pregunta para pensar, escrita por VERITAS</p>
      <p className="mt-1 font-serif text-xl leading-relaxed">{reflection.text}</p>
      <p className="mt-2 text-muted">No tiene una respuesta única: está aquí para pensarla.</p>
      {concept && (
        <p className="mt-3">
          <ButtonLink href={`/pensamiento-critico#${concept.id}`} variant="secondary">
            Ficha relacionada: {concept.name}
          </ButtonLink>
        </p>
      )}
    </>
  );
}

export function DailyReflection({ date }: { date?: string }) {
  const today = useToday();
  const day = date ?? today;
  return (
    <GlassCard className="flex flex-col" role="region" aria-labelledby="reflexion-titulo">
      <h2 id="reflexion-titulo" className="text-xl font-semibold">
        Reflexión del día
      </h2>
      {day ? <Body reflection={reflectionForDate(day)} /> : <p className="mt-3 text-muted">Cargando la reflexión de hoy…</p>}
    </GlassCard>
  );
}

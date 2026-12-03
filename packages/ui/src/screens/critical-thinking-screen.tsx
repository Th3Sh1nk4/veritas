import { ChevronDown, CircleCheck, CircleX, Lightbulb } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { Button, ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import {
  CONCEPTS,
  conceptById,
  EXERCISES,
  FOUR_STEPS,
  FOUR_STEPS_REFS,
  formatReference,
  KIND_LABEL,
  REFERENCES,
  searchConcepts,
  type Concept,
  type ConceptKind,
  type Exercise,
  type ReferenceId,
} from "../content/critical-thinking";

const KINDS: ConceptKind[] = ["falacia", "sesgo", "manipulacion"];

function References({ ids }: { ids: ReferenceId[] }) {
  return (
    <ul className="mt-1 space-y-1 text-sm text-muted">
      {ids.map((id) => (
        <li key={id}>{formatReference(REFERENCES[id])}</li>
      ))}
    </ul>
  );
}

function FourSteps() {
  return (
    <GlassCard>
      <h2 className="text-2xl font-semibold">Antes de compartir: cuatro pasos</h2>
      <p className="mt-2 max-w-3xl">
        Es el método que usan los verificadores profesionales: en lugar de leer una página de arriba abajo, se sale de ella para
        comprobar quién hay detrás y qué dicen otras fuentes.
      </p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FOUR_STEPS.map((s, i) => (
          <li key={s.title} className="rounded-xl border border-border p-4">
            <p className="font-serif text-lg font-semibold">
              <span aria-hidden="true" className="mr-2 text-muted">{i + 1}.</span>
              {s.title}
            </p>
            <p className="mt-1">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <ButtonLink href="/verificar">Verificar algo ahora</ButtonLink>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer font-semibold">Referencias</summary>
        <References ids={FOUR_STEPS_REFS} />
      </details>
    </GlassCard>
  );
}

function ConceptEntry({ concept }: { concept: Concept }) {
  return (
    <li id={concept.id} className="scroll-mt-24">
      <details className="glass group rounded-xl">
        <summary className="flex min-h-14 cursor-pointer list-none flex-col justify-center gap-0.5 rounded-xl px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="font-serif text-lg font-semibold">
            {concept.name}
            {concept.aka && <span className="font-sans text-base font-normal text-muted"> · {concept.aka.join(" · ")}</span>}
          </span>
          <span>{concept.summary}</span>
          <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline">
            <span className="group-open:hidden">Ver ejemplo y cómo reconocerlo</span>
            <span className="hidden group-open:inline">Cerrar</span>
            <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </span>
        </summary>
        <div className="space-y-3 border-t border-border px-4 py-4">
          <div>
            <p className="font-semibold">Ejemplo <span className="font-normal text-muted">(inventado)</span></p>
            <p className="mt-1 border-l-4 border-border-strong pl-3 italic">{concept.example}</p>
          </div>
          <div>
            <p className="font-semibold">Cómo reconocerlo</p>
            <ul className="mt-1 list-disc space-y-1 pl-6">
              {concept.detect.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold">Qué hacer</p>
            <p className="mt-1">{concept.respond}</p>
          </div>
          {concept.nuance && (
            <div className="rounded-lg bg-foreground/5 p-3">
              <p className="font-semibold">Matiz</p>
              <p className="mt-1">{concept.nuance}</p>
            </div>
          )}
          {concept.tool && (
            <ButtonLink href={concept.tool.href} variant="secondary">
              {concept.tool.label}
            </ButtonLink>
          )}
          <div>
            <p className="font-semibold">Referencias</p>
            <References ids={concept.refs} />
          </div>
        </div>
      </details>
    </li>
  );
}

function Catalog() {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const results = useMemo(() => searchConcepts(query), [query]);
  return (
    <>
      <GlassCard>
        <h2 className="text-2xl font-semibold">Catálogo</h2>
        <nav aria-label="Partes del catálogo" className="mt-3 flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <a key={k} href={`#${k}`} className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 font-semibold text-foreground no-underline">
              {KIND_LABEL[k].plural} ({CONCEPTS.filter((c) => c.kind === k).length})
            </a>
          ))}
          <a href="#ejercicios" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 font-semibold text-foreground no-underline">
            Ejercicios ({EXERCISES.length})
          </a>
        </nav>
        <label htmlFor={inputId} className="mt-5 block font-semibold">
          Buscar un concepto
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          placeholder="Por ejemplo: «y tú más», anclaje, gráfico"
          className="mt-1 min-h-12 w-full max-w-xl rounded-xl border border-border-strong bg-surface px-4 text-base"
        />
        <p role="status" className="mt-2 text-sm text-muted">
          {query.trim() ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"}` : ""}
        </p>
      </GlassCard>

      {KINDS.map((k) => {
        const items = results.filter((c) => c.kind === k);
        if (query.trim() && items.length === 0) return null;
        return (
          <section key={k} id={k} aria-labelledby={`${k}-titulo`} className="scroll-mt-24">
            <h2 id={`${k}-titulo`} className="text-2xl font-semibold">
              {KIND_LABEL[k].plural}
            </h2>
            <p className="mt-1 max-w-3xl text-muted">{KIND_LABEL[k].intro}</p>
            <ul className="mt-4 grid items-start gap-3 lg:grid-cols-2">
              {items.map((c) => (
                <ConceptEntry key={c.id} concept={c} />
              ))}
            </ul>
          </section>
        );
      })}
      {query.trim() && results.length === 0 && (
        <p className="text-muted">No hay ningún concepto con «{query.trim()}». Prueba con otra palabra.</p>
      )}
    </>
  );
}

type Answer = { selected: string; correct: boolean };

function ExerciseCard({ exercise, index, total, onAnswered, answer, onNext }: {
  exercise: Exercise;
  index: number;
  total: number;
  answer: Answer | undefined;
  onAnswered: (a: Answer) => void;
  onNext: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const name = useId();
  const right = conceptById(exercise.answer)!;

  function check() {
    if (!selected) {
      setMissing(true);
      return;
    }
    setMissing(false);
    onAnswered({ selected, correct: selected === exercise.answer });
  }

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted">
        Ejercicio {index + 1} de {total}
      </legend>
      <p className="mt-2 font-serif text-xl">{exercise.text}</p>
      <p className="mt-3 font-semibold">¿Qué es?</p>
      <div className="mt-2 grid gap-2">
        {exercise.options.map((id) => {
          const c = conceptById(id)!;
          return (
            <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border-strong px-4 py-2 has-[:checked]:bg-foreground/8">
              <input
                type="radio"
                name={name}
                value={id}
                checked={(answer?.selected ?? selected) === id}
                disabled={!!answer}
                onChange={() => setSelected(id)}
                className="size-5 shrink-0 accent-primary"
              />
              <span>
                <span className="font-semibold">{c.name}</span>
                <span className="text-muted"> · {KIND_LABEL[c.kind].singular}</span>
              </span>
              {answer && id === exercise.answer && (
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-tone-positive">
                  <CircleCheck aria-hidden="true" className="size-4" /> Correcta
                </span>
              )}
            </label>
          );
        })}
      </div>
      {missing && (
        <p role="alert" className="mt-2 text-tone-negative">
          Elige una opción antes de comprobar.
        </p>
      )}
      <div role="status" aria-live="polite">
        {answer && (
          <div className="mt-4 rounded-xl border border-border-strong p-4">
            <p className="flex items-center gap-2 font-semibold">
              {answer.correct ? (
                <>
                  <CircleCheck aria-hidden="true" className="size-5 text-tone-positive" /> Correcto.
                </>
              ) : (
                <>
                  <CircleX aria-hidden="true" className="size-5 text-tone-negative" /> No es correcto. La respuesta es: {right.name}.
                </>
              )}
            </p>
            <p className="mt-2">{exercise.explanation}</p>
            <a
              href={`#${right.id}`}
              onClick={() => document.getElementById(right.id)?.querySelector("details")?.setAttribute("open", "")}
              className="mt-2 inline-block underline"
            >
              Leer más sobre «{right.name}»
            </a>
          </div>
        )}
      </div>
      <div className="mt-4">
        {answer ? (
          <Button onClick={onNext}>{index + 1 < total ? "Siguiente ejercicio" : "Ver resultado"}</Button>
        ) : (
          <Button onClick={check}>Comprobar</Button>
        )}
      </div>
    </fieldset>
  );
}

function Exercises() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const total = EXERCISES.length;
  const finished = index >= total;
  const score = Object.values(answers).filter((a) => a.correct).length;

  function goTo(i: number) {
    setIndex(i);
    // El foco vuelve al título para que el lector de pantalla anuncie el nuevo ejercicio.
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  return (
    <section id="ejercicios" aria-labelledby="ejercicios-titulo" className="scroll-mt-24">
      <GlassCard strong>
        <h2 id="ejercicios-titulo" ref={headingRef} tabIndex={-1} className="flex items-center gap-2 text-2xl font-semibold outline-none">
          <Lightbulb aria-hidden="true" className="size-6" /> Practica
        </h2>
        <p className="mt-1 text-muted">
          Situaciones inventadas para practicar; no reproducen declaraciones reales. Tus respuestas no se guardan ni se envían a ningún sitio.
        </p>
        <div className="mt-5">
          {finished ? (
            <div role="status">
              <p className="font-serif text-2xl font-semibold">
                Has acertado {score} de {total}.
              </p>
              <p className="mt-2">
                {score === total
                  ? "¡Muy bien! Recuerda que reconocer una trampa no basta: hay que comprobar los datos."
                  : "Repasa los conceptos que has fallado y vuelve a intentarlo cuando quieras."}
              </p>
              <Button
                className="mt-4"
                onClick={() => {
                  setAnswers({});
                  goTo(0);
                }}
              >
                Volver a empezar
              </Button>
            </div>
          ) : (
            <ExerciseCard
              key={EXERCISES[index]!.id}
              exercise={EXERCISES[index]!}
              index={index}
              total={total}
              answer={answers[EXERCISES[index]!.id]}
              onAnswered={(a) => setAnswers((prev) => ({ ...prev, [EXERCISES[index]!.id]: a }))}
              onNext={() => goTo(index + 1)}
            />
          )}
        </div>
      </GlassCard>
    </section>
  );
}

export function CriticalThinkingScreen() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader sectionId="pensamiento-critico" />
      <FourSteps />
      <GlassCard>
        <h2 className="text-xl font-semibold">Antes de empezar</h2>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>
            <strong>Una falacia no demuestra que la conclusión sea falsa:</strong> solo que ese argumento no la sostiene. Puede haber
            otras razones para creerla.
          </li>
          <li>
            <strong>Los sesgos nos afectan a todos</strong>, también a quienes verifican. Sirven para revisarnos a nosotros mismos, no
            solo para señalar a los demás.
          </li>
          <li>Todos los ejemplos son inventados y no se refieren a personas, partidos ni medios reales.</li>
        </ul>
      </GlassCard>
      <Catalog />
      <Exercises />
    </div>
  );
}

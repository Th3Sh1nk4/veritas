import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import {
  filterHistory,
  formatHistoryDate,
  HISTORY,
  HISTORY_EXCLUDED,
  SCOPE_LABEL,
  type HistoryMilestone,
  type HistoryScope,
} from "../content/history";

const VERIFIED_ON = "3 de diciembre de 2026";
type Filter = HistoryScope | "todo";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "espana", label: SCOPE_LABEL.espana },
  { id: "internacional", label: SCOPE_LABEL.internacional },
];

function Milestone({ item }: { item: HistoryMilestone }) {
  const year = item.date.slice(0, 4);
  const titleId = `hito-${item.id}`;
  return (
    <li className="relative pl-8 sm:pl-10" aria-labelledby={titleId}>
      <span
        aria-hidden="true"
        className="absolute left-0 top-6 size-4 -translate-x-[7px] rounded-full border-2 border-foreground bg-surface"
      />
      <article className="glass rounded-xl p-5">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-serif text-3xl font-semibold">{year}</span>
          <span className="rounded-full border border-border-strong px-3 py-0.5 text-sm font-semibold">{SCOPE_LABEL[item.scope]}</span>
        </p>
        <h3 id={titleId} className="mt-2 font-serif text-xl font-semibold">
          {item.title}
        </h3>
        <p className="mt-1 text-muted">
          <time dateTime={item.date}>{formatHistoryDate(item.date)}</time> · {item.dateWhat}
        </p>
        <p className="mt-3">{item.summary}</p>
        <p className="mt-2 text-muted">{item.context}</p>
        <p className="mt-3 text-sm font-semibold">Documentos</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {item.links.map((l) =>
            l.internal ? (
              <ButtonLink key={l.href} href={l.href} variant="secondary">
                {l.label}
              </ButtonLink>
            ) : (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 underline"
              >
                {l.label}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only">(se abre en una ventana nueva)</span>
              </a>
            ),
          )}
          <a
            href={`https://www.wikidata.org/wiki/${item.wikidata}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 underline"
          >
            Ficha en Wikidata
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="sr-only">(se abre en una ventana nueva)</span>
          </a>
        </div>
      </article>
    </li>
  );
}

export function HistoryScreen() {
  const [filter, setFilter] = useState<Filter>("todo");
  const items = filterHistory(filter);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader sectionId="historia" />

      <GlassCard>
        <h2 className="text-xl font-semibold">Qué recoge esta línea del tiempo</h2>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>
            <strong>Las constituciones españolas y los grandes textos de derechos</strong>, desde 1789 hasta hoy: los que se aprobaron en
            España y los internacionales que hoy obligan a España o inspiraron su derecho.
          </li>
          <li>Cada texto se describe por lo que establece y por su contexto, sin valorarlo.</li>
          <li>
            Cada fecha se ha comprobado el {VERIFIED_ON} en Wikidata, en el propio texto original o en el BOE. Los textos antiguos enlazan a
            su transcripción en Wikisource, una biblioteca libre hecha por voluntarios.
          </li>
          <li>{HISTORY_EXCLUDED}</li>
        </ul>
      </GlassCard>

      <section aria-labelledby="cronologia-titulo">
        <h2 id="cronologia-titulo" className="text-2xl font-semibold">
          Cronología
        </h2>
        <div role="group" aria-label="Mostrar" className="mt-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {f.label} ({filterHistory(f.id).length})
            </button>
          ))}
        </div>
        <p role="status" className="mt-2 text-sm text-muted">
          {filter === "todo" ? `${items.length} textos` : `${items.length} textos de ámbito ${SCOPE_LABEL[filter].toLowerCase()}`}
        </p>
        <ol className="mt-4 flex flex-col gap-6 border-l-2 border-border-strong">
          {items.map((h) => (
            <Milestone key={h.id} item={h} />
          ))}
        </ol>
      </section>

      <p className="text-sm text-muted">
        Fuentes: Wikidata, Wikisource, Boletín Oficial del Estado, Naciones Unidas, Tribunal Europeo de Derechos Humanos y EUR-Lex,
        consultadas el {VERIFIED_ON}.
      </p>
    </div>
  );
}

import { bneCatalogUrl, openLibraryPageUrl } from "@veritas/source-connectors";
import { ExternalLink } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import { CATEGORY_LABEL, LIBRARY, type LibraryBook, type LibraryCategory } from "../content/library";

const CATEGORIES = Object.keys(CATEGORY_LABEL) as LibraryCategory[];
/** Libros que también se citan como referencia en Pensamiento crítico. */
const CITED_IN_CRITICAL_THINKING = new Set(["kahneman-pensar", "huff-estadisticas"]);
const VERIFIED_ON = "3 de diciembre de 2026";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function searchLibrary(query: string, books: LibraryBook[] = LIBRARY): LibraryBook[] {
  const q = norm(query.trim());
  if (!q) return books;
  return books.filter((b) => norm([b.title, b.originalTitle ?? "", b.author].join(" ")).includes(q));
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 underline">
      {children}
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="sr-only">(se abre en una ventana nueva)</span>
    </a>
  );
}

function BookCard({ book }: { book: LibraryBook }) {
  const surname = book.authorKey;
  return (
    <li className="glass flex flex-col rounded-xl p-5">
      <h3 className="font-serif text-xl font-semibold">{book.title}</h3>
      {book.originalTitle && (
        <p className="text-sm text-muted">
          Título original: {book.originalTitle}
        </p>
      )}
      <p className="mt-2">
        <span className="font-semibold">{book.author}</span> · {book.year}
        {book.yearNote && <span className="text-muted"> ({book.yearNote})</span>}
      </p>
      <p className="mt-2 flex-1">{book.about}</p>
      {CITED_IN_CRITICAL_THINKING.has(book.id) && (
        <p className="mt-3">
          <ButtonLink href="/pensamiento-critico" variant="secondary">
            Citado en Pensamiento crítico
          </ButtonLink>
        </p>
      )}
      <p className="mt-3 text-sm font-semibold">Buscar ediciones</p>
      <div className="flex flex-wrap gap-x-4 text-sm">
        <Ext href={bneCatalogUrl(`${book.title} ${surname}`)}>Biblioteca Nacional de España</Ext>
        <Ext href={openLibraryPageUrl(book.searchTitle, surname)}>Open Library</Ext>
        {book.wikidata && <Ext href={`https://www.wikidata.org/wiki/${book.wikidata}`}>Ficha en Wikidata</Ext>}
      </div>
    </li>
  );
}

export function LibraryScreen() {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const results = useMemo(() => searchLibrary(query), [query]);
  const searching = query.trim() !== "";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader sectionId="biblioteca" />

      <GlassCard>
        <h2 className="text-xl font-semibold">Cómo se ha hecho esta selección</h2>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>Son obras de referencia en su campo, que se citan habitualmente en la enseñanza.</li>
          <li>
            <strong>Es plural a propósito:</strong> incluye autores que se respondieron entre sí, como Burke y Paine, Marx y Hayek, o
            Rawls y Nozick. Que un libro esté aquí no significa que VERITAS comparta sus ideas.
          </li>
          <li>Las descripciones explican de qué trata cada obra, sin valorarla.</li>
          <li>
            El año de primera publicación se ha contrastado con Wikidata y con el catálogo de Open Library el {VERIFIED_ON}. VERITAS no
            reproduce los libros: enlaza a los catálogos para encontrar ediciones y bibliotecas.
          </li>
        </ul>
      </GlassCard>

      <GlassCard>
        <nav aria-label="Temas de la biblioteca" className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <a key={c} href={`#${c}`} className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 font-semibold text-foreground no-underline">
              {CATEGORY_LABEL[c].title} ({LIBRARY.filter((b) => b.category === c).length})
            </a>
          ))}
        </nav>
        <label htmlFor={inputId} className="mt-5 block font-semibold">
          Buscar por título o autor
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          placeholder="Por ejemplo: Orwell, libertad, ciencia"
          className="mt-1 min-h-12 w-full max-w-xl rounded-xl border border-border-strong bg-surface px-4 text-base"
        />
        <p role="status" className="mt-2 text-sm text-muted">
          {searching ? `${results.length} ${results.length === 1 ? "libro" : "libros"}` : ""}
        </p>
      </GlassCard>

      {CATEGORIES.map((c) => {
        const books = results.filter((b) => b.category === c);
        if (searching && books.length === 0) return null;
        return (
          <section key={c} id={c} aria-labelledby={`${c}-titulo`} className="scroll-mt-24">
            <h2 id={`${c}-titulo`} className="text-2xl font-semibold">
              {CATEGORY_LABEL[c].title}
            </h2>
            <p className="mt-1 max-w-3xl text-muted">{CATEGORY_LABEL[c].intro}</p>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {books.map((b) => (
                <BookCard key={b.id} book={b} />
              ))}
            </ul>
          </section>
        );
      })}
      {searching && results.length === 0 && <p className="text-muted">No hay ningún libro con «{query.trim()}» en la selección.</p>}

      <p className="text-sm text-muted">
        Fuentes: Wikidata (año de publicación) y Open Library, del Internet Archive (existencia de la obra en un catálogo abierto),
        consultadas el {VERIFIED_ON}. Búsqueda de ejemplares en el catálogo de la Biblioteca Nacional de España.
      </p>
    </div>
  );
}

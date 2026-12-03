import { z } from "zod";

/**
 * Open Library (Internet Archive): catálogo bibliográfico abierto.
 * Documentación: https://openlibrary.org/developers/api y https://openlibrary.org/dev/docs/api/search
 *
 * Condiciones de uso (revisadas el 2026-12-03): las API no deben usarse como «motor» de datos de
 * otros servicios; piden guardar en caché, no hacer cientos de peticiones de libros sueltos y
 * no superar 1 petición por segundo sin identificarse. Por eso VERITAS NO consulta Open Library
 * cada vez que alguien abre la Biblioteca: la lista se comprueba con este conector en una prueba
 * en directo (packages/ui/src/library.verify.test.ts) y la pantalla solo enlaza al catálogo.
 * Observado: una misma obra aparece repartida en varias fichas y su «primer año de publicación»
 * falla a menudo en los clásicos, así que no se usa como fuente del año.
 * Licencia: el Internet Archive no reclama derechos sobre los datos del catálogo
 * (https://openlibrary.org/developers/licensing).
 */
export const OPEN_LIBRARY = "https://openlibrary.org";
const FIELDS = "key,title,author_name,first_publish_year,edition_count,language";

const Doc = z
  .object({
    key: z.string().regex(/^\/works\/OL\d+W$/),
    title: z.string(),
    author_name: z.array(z.string()).optional(),
    first_publish_year: z.number().int().optional(),
    edition_count: z.number().int().optional(),
    language: z.array(z.string()).optional(),
  })
  .loose();
const SearchResponse = z.object({ numFound: z.number(), docs: z.array(z.unknown()) }).loose();

export interface OpenLibraryWork {
  /** Identificador de la obra, p. ej. "OL1068091W". */
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  editionCount: number;
  /** Hay al menos una edición en español registrada. */
  hasSpanishEdition: boolean;
  url: string;
}

export function parseOpenLibrarySearch(body: string): OpenLibraryWork[] {
  const parsed = SearchResponse.parse(JSON.parse(body));
  const works: OpenLibraryWork[] = [];
  for (const raw of parsed.docs) {
    const d = Doc.safeParse(raw);
    if (!d.success) continue;
    const workId = d.data.key.slice("/works/".length);
    works.push({
      workId,
      title: d.data.title,
      authors: d.data.author_name ?? [],
      firstPublishYear: d.data.first_publish_year ?? null,
      editionCount: d.data.edition_count ?? 0,
      hasSpanishEdition: (d.data.language ?? []).includes("spa"),
      url: `${OPEN_LIBRARY}/works/${workId}`,
    });
  }
  return works;
}

export function openLibrarySearchUrl(title: string, author: string, limit = 5): string {
  const u = new URL("/search.json", OPEN_LIBRARY);
  u.searchParams.set("title", title);
  u.searchParams.set("author", author);
  u.searchParams.set("fields", FIELDS);
  u.searchParams.set("limit", String(limit));
  return u.toString();
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * De los resultados, la obra cuyo autor contiene `authorSurname` y con más ediciones
 * (la obra principal suele concentrar las ediciones; las recopilaciones tienen menos).
 */
export function pickWork(works: OpenLibraryWork[], authorSurname: string): OpenLibraryWork | null {
  const s = norm(authorSurname);
  return works.filter((w) => w.authors.some((a) => norm(a).includes(s))).sort((a, b) => b.editionCount - a.editionCount)[0] ?? null;
}

/** Página de búsqueda de Open Library (para personas, no la API). */
export function openLibraryPageUrl(title: string, author: string): string {
  const u = new URL("/search", OPEN_LIBRARY);
  u.searchParams.set("title", title);
  u.searchParams.set("author", author);
  return u.toString();
}

/** Enlace de búsqueda en el catálogo de la Biblioteca Nacional de España (solo enlace, sin consultas automáticas). */
export function bneCatalogUrl(query: string): string {
  return `https://catalogo.bne.es/discovery/search?query=any,contains,${encodeURIComponent(query)}&vid=34BNE_INST:CATALOGO`;
}

export const OPEN_LIBRARY_ATTRIBUTION = "Datos bibliográficos: Open Library (Internet Archive)";

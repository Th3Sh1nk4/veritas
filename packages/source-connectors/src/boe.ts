import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import {
  compactDateTimeToIso,
  compactDateToIso,
  formatError,
  httpGet,
  parseJson,
  SourceError,
  toCompactDate,
  type HttpOptions,
} from "./http";

/**
 * Conector del BOE (datos abiertos).
 * Documentación: https://www.boe.es/datosabiertos/api/api.php y las guías en PDF
 * «API para el acceso a los sumarios del BOE» (28-06-2024) y
 * «API para el acceso a la colección de Legislación Consolidada» (02-09-2025).
 */
const BASE = "https://www.boe.es/datosabiertos/api";

const oneOrMany = <T extends z.ZodType>(s: T) => z.union([s, z.array(s)]).transform((v) => (Array.isArray(v) ? v : [v]));
const CodeText = z.object({ codigo: z.string(), texto: z.string() });

// ---------------------------------------------------------------------------------------------
// Sumario diario
// ---------------------------------------------------------------------------------------------
const UrlPdf = z.object({ texto: z.string() }).loose();
const SumarioItem = z
  .object({
    identificador: z.string(),
    titulo: z.string(),
    url_pdf: UrlPdf.optional(),
    url_html: z.string().optional(),
    url_xml: z.string().optional(),
  })
  .loose();
const Epigrafe = z.object({ nombre: z.string(), item: oneOrMany(SumarioItem) }).loose();
const Departamento = z
  .object({ codigo: z.string().optional(), nombre: z.string(), epigrafe: oneOrMany(Epigrafe).optional(), item: oneOrMany(SumarioItem).optional() })
  .loose();
const Seccion = z.object({ codigo: z.string(), nombre: z.string(), departamento: oneOrMany(Departamento).optional() }).loose();
const SumarioResponse = z.object({
  status: z.object({ code: z.string() }),
  data: z.object({
    sumario: z.object({
      metadatos: z.object({ publicacion: z.string(), fecha_publicacion: z.string() }).loose(),
      diario: oneOrMany(
        z
          .object({
            numero: z.string().optional(),
            sumario_diario: z.object({ identificador: z.string(), url_pdf: UrlPdf.optional() }).loose(),
            seccion: oneOrMany(Seccion).optional(),
          })
          .loose(),
      ),
    }),
  }),
});

export interface BoeSummaryItem {
  id: string;
  title: string;
  section: string;
  department: string;
  heading: string | null;
  urlHtml: string | null;
  urlPdf: string | null;
}

export interface BoeDailySummary {
  date: string;
  editions: { number: string | null; id: string; pdfUrl: string | null }[];
  items: BoeSummaryItem[];
}

// ---------------------------------------------------------------------------------------------
// Legislación consolidada
// ---------------------------------------------------------------------------------------------
const Norma = z
  .object({
    fecha_actualizacion: z.string(),
    identificador: z.string(),
    ambito: CodeText,
    departamento: CodeText,
    rango: CodeText,
    fecha_disposicion: z.string().optional(),
    numero_oficial: z.string().optional(),
    titulo: z.string(),
    diario: z.string(),
    fecha_publicacion: z.string(),
    diario_numero: z.string().optional(),
    fecha_vigencia: z.string().optional(),
    estatus_derogacion: z.string().optional(),
    estatus_anulacion: z.string().optional(),
    vigencia_agotada: z.string().optional(),
    estado_consolidacion: CodeText,
    url_eli: z.string().optional(),
    url_html_consolidada: z.string(),
  })
  .loose();
const NormaList = z.object({ status: z.object({ code: z.string() }), data: z.array(Norma).or(z.literal("")).transform((d) => (d === "" ? [] : d)) });

/**
 * Situación de una norma según los indicadores del BOE.
 * «unknown» cuando el listado no incluye los indicadores de derogación/anulación (solo los da /metadatos).
 */
export type BoeNormStatus = "in_force" | "repealed" | "annulled" | "expired" | "unknown";

export interface BoeNorm {
  id: string;
  title: string;
  rank: string;
  rankCode: string;
  department: string;
  scope: string;
  officialNumber: string | null;
  dispositionDate: string | null;
  publicationDate: string | null;
  effectiveDate: string | null;
  updatedAt: string | null;
  consolidationState: string;
  status: BoeNormStatus;
  eliUrl: string | null;
  consolidatedUrl: string;
}

function normStatus(n: z.infer<typeof Norma>): BoeNormStatus {
  if (n.estatus_anulacion === "S") return "annulled";
  if (n.estatus_derogacion === "S") return "repealed";
  if (n.vigencia_agotada === "S") return "expired";
  if (n.estatus_derogacion === "N" && n.estatus_anulacion === "N") return "in_force";
  return "unknown";
}

function toNorm(n: z.infer<typeof Norma>): BoeNorm {
  return {
    id: n.identificador,
    title: n.titulo,
    rank: n.rango.texto,
    rankCode: n.rango.codigo,
    department: n.departamento.texto,
    scope: n.ambito.texto,
    officialNumber: n.numero_oficial ?? null,
    dispositionDate: compactDateToIso(n.fecha_disposicion),
    publicationDate: compactDateToIso(n.fecha_publicacion),
    effectiveDate: compactDateToIso(n.fecha_vigencia),
    updatedAt: compactDateTimeToIso(n.fecha_actualizacion),
    consolidationState: n.estado_consolidacion.texto,
    status: normStatus(n),
    eliUrl: n.url_eli ?? null,
    consolidatedUrl: n.url_html_consolidada,
  };
}

const BOE_ID = /^BOE-[A-Z]-\d{4}-\d{1,6}$/;

/**
 * Convierte texto libre en términos seguros para la sintaxis de búsqueda del BOE
 * («campo:valor» unidos con and/or). Se eliminan caracteres con significado especial y las palabras
 * reservadas, para que la búsqueda de una persona no altere la consulta.
 */
export function searchTerms(text: string): string[] {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !["and", "or", "not", "y", "o", "de", "la", "el", "los", "las", "del", "en"].includes(w))
    .slice(0, 8);
}

export interface ConsolidatedSearch {
  /** Palabras que deben aparecer en el título. */
  title?: string;
  /** Palabras que deben aparecer en el texto de la norma. */
  text?: string;
  /** Solo normas cuya vigencia no se ha agotado. */
  onlyCurrent?: boolean;
  publishedFrom?: string;
  publishedTo?: string;
  limit?: number;
  offset?: number;
}

export class BoeClient {
  constructor(private readonly http: HttpOptions = {}) {}

  private async getJson(path: string) {
    const raw = await httpGet("boe", `${BASE}${path}`, "application/json", this.http);
    if (raw.status === 404) throw new SourceError("boe", "not_found", "El BOE no tiene información para esa consulta.", 404);
    if (raw.status === 400) throw new SourceError("boe", "invalid_input", "El BOE ha rechazado la consulta por ser incorrecta.", 400);
    if (raw.status !== 200) throw new SourceError("boe", "http", `El BOE ha respondido con el código ${raw.status}.`, raw.status);
    return parseJson("boe", raw);
  }

  /** Sumario del BOE de un día. Los días sin BOE (p. ej. domingos) devuelven not_found. */
  async getDailySummary(date: Date | string): Promise<BoeDailySummary> {
    const parsed = SumarioResponse.safeParse(await this.getJson(`/boe/sumario/${toCompactDate(date)}`));
    if (!parsed.success) throw formatError("boe", "sumario");
    const s = parsed.data.data.sumario;
    const items: BoeSummaryItem[] = [];
    for (const diario of s.diario)
      for (const sec of diario.seccion ?? [])
        for (const dep of sec.departamento ?? []) {
          const push = (it: z.infer<typeof SumarioItem>, heading: string | null) =>
            items.push({
              id: it.identificador,
              title: it.titulo,
              section: sec.nombre,
              department: dep.nombre,
              heading,
              urlHtml: it.url_html ?? null,
              urlPdf: it.url_pdf?.texto ?? null,
            });
          for (const ep of dep.epigrafe ?? []) for (const it of ep.item) push(it, ep.nombre);
          for (const it of dep.item ?? []) push(it, null);
        }
    return {
      date: compactDateToIso(s.metadatos.fecha_publicacion) ?? "",
      editions: s.diario.map((d) => ({ number: d.numero ?? null, id: d.sumario_diario.identificador, pdfUrl: d.sumario_diario.url_pdf?.texto ?? null })),
      items,
    };
  }

  /** Busca en la legislación consolidada. Ordena por fecha de publicación descendente. */
  async searchConsolidated(q: ConsolidatedSearch): Promise<BoeNorm[]> {
    const parts: string[] = [];
    const title = searchTerms(q.title ?? "");
    const text = searchTerms(q.text ?? "");
    if (title.length) parts.push(title.map((w) => `titulo:${w}`).join(" and "));
    if (text.length) parts.push(text.map((w) => `texto:${w}`).join(" and "));
    if (q.onlyCurrent) parts.push("vigencia_agotada:N");
    const range: Record<string, { gte?: string; lte?: string }> = {};
    if (q.publishedFrom || q.publishedTo)
      range.fecha_publicacion = {
        ...(q.publishedFrom ? { gte: toCompactDate(q.publishedFrom) } : {}),
        ...(q.publishedTo ? { lte: toCompactDate(q.publishedTo) } : {}),
      };
    const query = { query: { query_string: { query: parts.join(" and ") }, range }, sort: [{ fecha_publicacion: "desc" }] };
    const limit = Math.min(Math.max(q.limit ?? 20, 1), 100);
    const params = new URLSearchParams({ limit: String(limit), offset: String(Math.max(q.offset ?? 0, 0)) });
    if (parts.length || Object.keys(range).length) params.set("query", JSON.stringify(query));
    const parsed = NormaList.safeParse(await this.getJson(`/legislacion-consolidada?${params}`));
    if (!parsed.success) throw formatError("boe", "lista de normas");
    return parsed.data.data.map(toNorm);
  }

  /** Metadatos de una norma consolidada, incluida su situación (vigente, derogada, anulada). */
  async getNorm(id: string): Promise<BoeNorm> {
    if (!BOE_ID.test(id)) throw new SourceError("boe", "invalid_input", "Identificador del BOE no válido (ejemplo: BOE-A-1978-31229).");
    const parsed = NormaList.safeParse(await this.getJson(`/legislacion-consolidada/id/${id}/metadatos`));
    if (!parsed.success || !parsed.data.data[0]) throw formatError("boe", "metadatos");
    return toNorm(parsed.data.data[0]);
  }
}

// ---------------------------------------------------------------------------------------------
// Texto consolidado y análisis (respuestas en XML; formatos comprobados con respuestas reales)
// ---------------------------------------------------------------------------------------------

export interface BoeTextBlockRef {
  id: string;
  title: string;
  updatedAt: string | null;
}

export interface BoeParagraph {
  /** Clase de párrafo del BOE: articulo, parrafo, parrafo_2, nota_pie, titulo… */
  kind: string;
  text: string;
}

export interface BoeBlockVersion {
  /** Norma que introdujo esta redacción. */
  normId: string;
  publicationDate: string | null;
  effectiveDate: string | null;
  paragraphs: BoeParagraph[];
}

export interface BoeTextBlock {
  id: string;
  type: string;
  title: string;
  /** Versiones de más antigua a más reciente. La última es la redacción vigente consolidada. */
  versions: BoeBlockVersion[];
}

export interface BoeRelation {
  normId: string;
  relation: string;
  text: string;
}

export interface BoeAnalysis {
  subjects: string[];
  /** Normas anteriores afectadas por esta (deroga, modifica…). */
  earlier: BoeRelation[];
  /** Normas posteriores que afectan a esta (la modifican, derogan…). */
  later: BoeRelation[];
}

const xml = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  isArray: (name) => ["bloque", "anterior", "posterior", "materia", "nota"].includes(name),
});

const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
function decodeXmlText(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
      }
      return XML_ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+/g, " ")
    .trim();
}

const attr = (attrs: string, name: string) => attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1] ?? null;
const BLOCK_ID = /^[A-Za-z0-9_-]{1,40}$/;
const text = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "#text" in v ? String((v as { "#text": unknown })["#text"]) : "");

export function parseBoeIndex(body: string): BoeTextBlockRef[] {
  const j = xml.parse(body) as { response?: { data?: { bloque?: { id?: unknown; titulo?: unknown; fecha_actualizacion?: unknown }[] } } };
  const blocks = j.response?.data?.bloque;
  if (!Array.isArray(blocks)) throw formatError("boe", "índice del texto");
  return blocks.map((b) => ({ id: text(b.id), title: text(b.titulo).trim(), updatedAt: compactDateToIso(text(b.fecha_actualizacion)) }));
}

export function parseBoeBlock(body: string): BoeTextBlock {
  const head = body.match(/<bloque\s+([^>]*)>/);
  if (!head) throw formatError("boe", "bloque de texto");
  const versions: BoeBlockVersion[] = [];
  for (const v of body.matchAll(/<version\s+([^>]*)>([\s\S]*?)<\/version>/g)) {
    const paragraphs: BoeParagraph[] = [];
    for (const p of v[2]!.matchAll(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/g)) {
      const t = decodeXmlText(p[2]!);
      if (t) paragraphs.push({ kind: attr(p[1] ?? "", "class") ?? "parrafo", text: t });
    }
    versions.push({
      normId: attr(v[1]!, "id_norma") ?? "",
      publicationDate: compactDateToIso(attr(v[1]!, "fecha_publicacion")),
      effectiveDate: compactDateToIso(attr(v[1]!, "fecha_vigencia")),
      paragraphs,
    });
  }
  versions.sort((a, b) => (a.effectiveDate ?? "").localeCompare(b.effectiveDate ?? ""));
  return {
    id: attr(head[1]!, "id") ?? "",
    type: attr(head[1]!, "tipo") ?? "",
    title: decodeXmlText(attr(head[1]!, "titulo") ?? ""),
    versions,
  };
}

export function parseBoeAnalysis(body: string): BoeAnalysis {
  type Rel = { id_norma?: unknown; relacion?: unknown; texto?: unknown };
  const j = xml.parse(body) as {
    response?: { data?: { analisis?: { materias?: { materia?: unknown[] }; referencias?: { anteriores?: { anterior?: Rel[] }; posteriores?: { posterior?: Rel[] } } } } };
  };
  const a = j.response?.data?.analisis;
  if (!a) throw formatError("boe", "análisis");
  const rel = (r: Rel): BoeRelation => ({ normId: text(r.id_norma), relation: text(r.relacion).trim(), text: text(r.texto).trim() });
  return {
    subjects: (a.materias?.materia ?? []).map(text).filter(Boolean),
    earlier: (a.referencias?.anteriores?.anterior ?? []).map(rel),
    later: (a.referencias?.posteriores?.posterior ?? []).map(rel),
  };
}

export class BoeTextClient {
  constructor(private readonly http: HttpOptions = {}) {}

  private async getXml(id: string, path: string): Promise<string> {
    if (!BOE_ID.test(id)) throw new SourceError("boe", "invalid_input", "Identificador del BOE no válido (ejemplo: BOE-A-1978-31229).");
    const raw = await httpGet("boe", `${BASE}/legislacion-consolidada/id/${id}${path}`, "application/xml", this.http);
    if (raw.status === 404) throw new SourceError("boe", "not_found", "El BOE no tiene el texto consolidado de esa norma.", 404);
    if (raw.status !== 200) throw new SourceError("boe", "http", `El BOE ha respondido con el código ${raw.status}.`, raw.status);
    if (!raw.body.trimStart().startsWith("<")) throw formatError("boe", "XML");
    return raw.body;
  }

  /** Índice de bloques (preámbulo, títulos, artículos, disposiciones…). */
  async getIndex(id: string): Promise<BoeTextBlockRef[]> {
    return parseBoeIndex(await this.getXml(id, "/texto/indice"));
  }

  /** Texto de un bloque con todas sus versiones. */
  async getBlock(id: string, blockId: string): Promise<BoeTextBlock> {
    if (!BLOCK_ID.test(blockId)) throw new SourceError("boe", "invalid_input", "Identificador de bloque no válido.");
    return parseBoeBlock(await this.getXml(id, `/texto/bloque/${blockId}`));
  }

  /** Materias y relaciones con otras normas (qué modifica y quién la modifica). */
  async getAnalysis(id: string): Promise<BoeAnalysis> {
    return parseBoeAnalysis(await this.getXml(id, "/analisis"));
  }
}

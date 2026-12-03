/**
 * Historia en VERITAS: las constituciones españolas y los grandes textos de derechos (1789 → hoy).
 *
 * Criterios (documentados en docs/SOURCES.md y visibles en la pantalla):
 * - Solo textos: constituciones promulgadas en España, leyes fundamentales y declaraciones o
 *   tratados de derechos que hoy obligan a España o inspiraron su derecho.
 * - Descripción documental: qué establece cada texto y en qué contexto, sin valorarlo.
 * - Cada fecha tiene una prueba comprobable (`evidence`): el valor en Wikidata, la frase en el
 *   texto original transcrito en Wikisource o la ficha del BOE. Comprobación en vivo:
 *   src/history.verify.test.ts (VERITAS_LIVE=1), hecha el 2026-12-03.
 * - Los años solo con precisión anual en Wikidata (1812, 1837, 1845, 1869) se fechan con el pie
 *   de firma del propio texto.
 */

export type HistoryScope = "espana" | "internacional";

export const SCOPE_LABEL: Record<HistoryScope, string> = {
  espana: "España",
  internacional: "Internacional",
};

export type DateEvidence =
  /** Valor de fecha en Wikidata con precisión de día (P571 creación, P577 publicación, P585 fecha). */
  | { kind: "wikidata"; property: "P571" | "P577" | "P585"; value: string }
  /** Frase que figura en el texto original (transcripción de Wikisource o ficha del BOE). */
  | { kind: "text"; url: string; phrase: string };

export interface HistoryLink {
  label: string;
  href: string;
  /** Enlace dentro de VERITAS (no se abre en ventana nueva). */
  internal?: boolean;
}

export interface HistoryMilestone {
  id: string;
  scope: HistoryScope;
  /** Fecha en formato AAAA-MM-DD, la que se muestra y por la que se ordena. */
  date: string;
  /** Qué ocurrió en esa fecha («Firmada en Cádiz», «Publicada en el BOE»…). */
  dateWhat: string;
  title: string;
  wikidata: string;
  /** Qué establece el texto. */
  summary: string;
  /** Contexto y qué pasó después, sin valoraciones. */
  context: string;
  evidence: DateEvidence[];
  links: HistoryLink[];
}

const ws = (title: string) => `https://es.wikisource.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
const wsRaw = (title: string) => `https://es.wikisource.org/w/index.php?action=raw&title=${encodeURIComponent(title)}`;
const boe = (id: string) => `https://www.boe.es/buscar/doc.php?id=${id}`;
const WIKISOURCE = "Texto en Wikisource";

export const HISTORY: HistoryMilestone[] = [
  {
    id: "ddhc-1789",
    scope: "internacional",
    date: "1789-08-26",
    dateWhat: "Aprobada por la Asamblea Nacional de Francia",
    title: "Declaración de los Derechos del Hombre y del Ciudadano",
    wikidata: "Q169759",
    summary:
      "Proclama que las personas nacen libres e iguales en derechos, la soberanía de la nación, la separación de poderes, la presunción de inocencia y la libertad de opinión y de prensa.",
    context:
      "Se aprobó al comienzo de la Revolución francesa. Sirvió de modelo a muchas constituciones posteriores y sigue en vigor en Francia como parte de su Constitución.",
    evidence: [{ kind: "wikidata", property: "P577", value: "1789-08-26" }],
    links: [
      { label: WIKISOURCE, href: ws("Declaración de los Derechos del Hombre y del Ciudadano") },
      {
        label: "Texto original en francés (Consejo Constitucional)",
        href: "https://www.conseil-constitutionnel.fr/le-bloc-de-constitutionnalite/declaration-des-droits-de-l-homme-et-du-citoyen-de-1789",
      },
    ],
  },
  {
    id: "constitucion-1812",
    scope: "espana",
    date: "1812-03-18",
    dateWhat: "Firmada por las Cortes en Cádiz",
    title: "Constitución de 1812 (Constitución de Cádiz)",
    wikidata: "Q1421412",
    summary:
      "Primera constitución aprobada por unas Cortes españolas. Establece que la soberanía reside en la nación, la separación de poderes y una monarquía limitada por la Constitución.",
    context:
      "Se aprobó en Cádiz durante la guerra de la Independencia. Fernando VII la anuló en 1814; volvió a aplicarse entre 1820 y 1823 y de nuevo entre 1836 y 1837.",
    evidence: [{ kind: "text", url: wsRaw("Constitución española de 1812"), phrase: "dieciocho de marzo del año mil ochocientos doce" }],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1812") }],
  },
  {
    id: "constitucion-1837",
    scope: "espana",
    date: "1837-06-18",
    dateWhat: "Promulgada en Madrid",
    title: "Constitución de 1837",
    wikidata: "Q1814484",
    summary: "Crea unas Cortes con dos cámaras, Congreso y Senado, y recoge derechos como la libertad de imprenta sin censura previa.",
    context:
      "Se aprobó durante la regencia de María Cristina de Borbón, en la minoría de edad de Isabel II, y en plena primera guerra carlista.",
    evidence: [{ kind: "text", url: wsRaw("Constitución española de 1837"), phrase: "18 de Junio de 1837" }],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1837") }],
  },
  {
    id: "constitucion-1845",
    scope: "espana",
    date: "1845-05-23",
    dateWhat: "Promulgada en Madrid",
    title: "Constitución de 1845",
    wikidata: "Q1567593",
    summary: "Reparte la soberanía entre las Cortes y la Corona, y el Senado pasa a estar formado por miembros nombrados por la reina.",
    context:
      "Se aprobó en el reinado de Isabel II, con gobiernos del Partido Moderado. Estuvo vigente, con interrupciones, hasta la revolución de 1868.",
    evidence: [{ kind: "text", url: wsRaw("Constitución española de 1845"), phrase: "23 de Mayo de 1845" }],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1845") }],
  },
  {
    id: "constitucion-1869",
    scope: "espana",
    date: "1869-06-01",
    dateWhat: "Aprobada por las Cortes Constituyentes",
    title: "Constitución de 1869",
    wikidata: "Q1814738",
    summary:
      "Reconoce el sufragio universal masculino y una amplia declaración de derechos, entre ellos la libertad de cultos y los derechos de reunión y asociación.",
    context:
      "Se aprobó tras la revolución de 1868, que puso fin al reinado de Isabel II. Mantuvo la monarquía, que ocupó Amadeo de Saboya entre 1871 y 1873.",
    evidence: [{ kind: "text", url: wsRaw("Constitución española de 1869"), phrase: "Junio de 1869" }],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1869") }],
  },
  {
    id: "constitucion-1876",
    scope: "espana",
    date: "1876-06-30",
    dateWhat: "Promulgada en Madrid",
    title: "Constitución de 1876",
    wikidata: "Q2995223",
    summary: "Comparte la soberanía entre el rey y las Cortes y deja muchos derechos para que los regulen leyes posteriores.",
    context:
      "Es la Constitución de la Restauración borbónica, con Alfonso XII, impulsada por Antonio Cánovas del Castillo. Quedó suspendida tras el golpe de Estado de Miguel Primo de Rivera en 1923.",
    evidence: [
      { kind: "wikidata", property: "P577", value: "1876-06-30" },
      { kind: "text", url: wsRaw("Constitución española de 1876"), phrase: "30 de Junio de 1876" },
    ],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1876") }],
  },
  {
    id: "constitucion-1931",
    scope: "espana",
    date: "1931-12-09",
    dateWhat: "Aprobada por las Cortes Constituyentes",
    title: "Constitución de 1931",
    wikidata: "Q2745432",
    summary:
      "Define España como una república democrática. Reconoce el voto de las mujeres (artículo 36), el divorcio, la separación entre la Iglesia y el Estado y la autonomía de las regiones.",
    context:
      "Es la Constitución de la Segunda República. Las mujeres votaron por primera vez en unas elecciones generales el 19 de noviembre de 1933. Dejó de aplicarse con la guerra civil (1936-1939) y la dictadura posterior.",
    evidence: [
      { kind: "wikidata", property: "P577", value: "1931-12-09" },
      { kind: "text", url: wsRaw("Constitución española de 1931"), phrase: "9 de Diciembre de 1931" },
    ],
    links: [{ label: WIKISOURCE, href: ws("Constitución española de 1931") }],
  },
  {
    id: "fuero-1945",
    scope: "espana",
    date: "1945-07-17",
    dateWhat: "Aprobado como ley fundamental",
    title: "Fuero de los Españoles",
    wikidata: "Q2961208",
    summary:
      "Enumera derechos y deberes, pero establece que su ejercicio no puede atentar contra la unidad espiritual, nacional y social de España (artículo 33) y permite suspenderlos.",
    context:
      "Fue una de las leyes fundamentales de la dictadura de Francisco Franco, que no tuvo una constitución. No había partidos políticos permitidos ni elecciones libres.",
    evidence: [{ kind: "wikidata", property: "P585", value: "1945-07-17" }],
    links: [{ label: WIKISOURCE, href: ws("Fuero de los Españoles de 1945") }],
  },
  {
    id: "dudh-1948",
    scope: "internacional",
    date: "1948-12-10",
    dateWhat: "Aprobada por la Asamblea General de la ONU en París",
    title: "Declaración Universal de Derechos Humanos",
    wikidata: "Q7813",
    summary:
      "Enumera en 30 artículos los derechos civiles, políticos, económicos, sociales y culturales que corresponden a todas las personas, sin distinción alguna.",
    context:
      "Se aprobó tras la Segunda Guerra Mundial. No es un tratado, pero la Constitución de 1978 obliga a interpretar los derechos fundamentales de acuerdo con ella (artículo 10.2).",
    evidence: [{ kind: "wikidata", property: "P571", value: "1948-12-10" }],
    links: [{ label: "Texto en la web de Naciones Unidas", href: "https://www.un.org/es/about-us/universal-declaration-of-human-rights" }],
  },
  {
    id: "cedh-1950",
    scope: "internacional",
    date: "1950-11-04",
    dateWhat: "Firmado en Roma",
    title: "Convenio Europeo de Derechos Humanos",
    wikidata: "Q183191",
    summary:
      "Tratado del Consejo de Europa que protege derechos como la vida, la libertad, un juicio justo y la libertad de expresión, y crea el Tribunal Europeo de Derechos Humanos, al que puede acudir cualquier persona.",
    context:
      "España lo ratificó tras la llegada de la democracia: el instrumento de ratificación se publicó en el BOE el 10 de octubre de 1979.",
    evidence: [{ kind: "text", url: boe("BOE-A-1979-24010"), phrase: "hecho en Roma el 4 de noviembre de 1950" }],
    links: [
      { label: "Texto en la web del Tribunal Europeo (PDF)", href: "https://www.echr.coe.int/documents/d/echr/convention_SPA" },
      { label: "Ratificación de España en el BOE", href: boe("BOE-A-1979-24010") },
    ],
  },
  {
    id: "reforma-politica-1977",
    scope: "espana",
    date: "1977-01-05",
    dateWhat: "Publicada en el BOE",
    title: "Ley para la Reforma Política",
    wikidata: "Q9022091",
    summary:
      "Establece que la democracia se basa en la supremacía de la ley como expresión de la voluntad soberana del pueblo y crea unas Cortes elegidas por sufragio universal, con Congreso y Senado.",
    context:
      "La aprobaron las propias Cortes de la dictadura y se ratificó en referéndum en diciembre de 1976. Abrió el camino a las primeras elecciones generales democráticas desde 1936, celebradas el 15 de junio de 1977.",
    evidence: [{ kind: "text", url: boe("BOE-A-1977-165"), phrase: "de 5 de enero de 1977" }],
    links: [{ label: "Texto en el BOE", href: boe("BOE-A-1977-165") }],
  },
  {
    id: "constitucion-1978",
    scope: "espana",
    date: "1978-12-29",
    dateWhat: "Publicada en el BOE",
    title: "Constitución de 1978",
    wikidata: "Q847664",
    summary:
      "Define España como un Estado social y democrático de derecho y una monarquía parlamentaria, reconoce derechos fundamentales protegidos por los tribunales y organiza el Estado en comunidades autónomas.",
    context: "Se ratificó en referéndum el 6 de diciembre de 1978 y es la Constitución vigente.",
    evidence: [
      { kind: "wikidata", property: "P577", value: "1978-12-29" },
      { kind: "text", url: boe("BOE-A-1978-31229"), phrase: "de 29 de diciembre de 1978" },
    ],
    links: [
      { label: "Leer el texto vigente en VERITAS", href: "/legislacion?id=BOE-A-1978-31229", internal: true },
      { label: "Texto en el BOE", href: boe("BOE-A-1978-31229") },
    ],
  },
  {
    id: "carta-ue-2000",
    scope: "internacional",
    date: "2000-12-07",
    dateWhat: "Proclamada en Niza",
    title: "Carta de los Derechos Fundamentales de la Unión Europea",
    wikidata: "Q265236",
    summary:
      "Reúne en un solo texto los derechos civiles, políticos, económicos y sociales que deben respetar las instituciones de la Unión Europea y los países cuando aplican el derecho de la Unión.",
    context: "Es jurídicamente obligatoria desde la entrada en vigor del Tratado de Lisboa, el 1 de diciembre de 2009.",
    evidence: [
      { kind: "text", url: "https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:12016P/TXT", phrase: "7 de diciembre de 2000" },
    ],
    links: [{ label: "Texto en EUR-Lex", href: "https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:12016P/TXT" }],
  },
];

/** Constituciones que no aparecen en la línea del tiempo y por qué. */
export const HISTORY_EXCLUDED =
  "No se incluyen el Estatuto de Bayona (1808) ni el Estatuto Real (1834), que fueron otorgados por el rey sin unas Cortes constituyentes, ni los proyectos de 1856 y 1873, que no llegaron a entrar en vigor.";

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** «1812-03-18» → «18 de marzo de 1812». */
export function formatHistoryDate(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

export function filterHistory(scope: HistoryScope | "todo", items: HistoryMilestone[] = HISTORY): HistoryMilestone[] {
  return items.filter((h) => scope === "todo" || h.scope === scope);
}

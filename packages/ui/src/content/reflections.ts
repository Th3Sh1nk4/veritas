/**
 * Reflexión del día de VERITAS.
 *
 * Criterios (documentados en docs/SOURCES.md y visibles en la tarjeta):
 * - Citas: solo textos en dominio público o textos legales y declaraciones oficiales, copiados
 *   literalmente de una edición que se puede consultar. Cada una tiene `check`, un fragmento que
 *   debe aparecer tal cual en `source.url`. Comprobación en vivo: src/reflections.verify.test.ts
 *   (VERITAS_LIVE=1), hecha el 2026-12-04.
 * - No se usan frases de internet sin fuente: muchas «citas célebres» no aparecen en la obra del
 *   autor (por ejemplo, «Odia el delito y compadece al delincuente» no aparece en los textos de
 *   Concepción Arenal que hay en Wikisource), así que no se incluyen.
 * - No se usan traducciones con derechos: solo originales en español.
 * - Preguntas para pensar: escritas por VERITAS, señaladas como tales, sin respuesta impuesta y
 *   enlazadas a la ficha de Pensamiento crítico relacionada.
 * - Todo el mundo ve la misma reflexión el mismo día (hora de Madrid).
 */

export interface ReflectionSource {
  label: string;
  url: string;
}

export interface QuoteReflection {
  kind: "cita";
  id: string;
  text: string;
  author: string;
  work: string;
  year: number;
  /** Capítulo, artículo o aforismo. */
  place: string;
  context: string;
  source: ReflectionSource;
  /** Fragmento que debe aparecer literalmente en la fuente. */
  check: string;
}

export interface QuestionReflection {
  kind: "pregunta";
  id: string;
  text: string;
  /** Ficha de Pensamiento crítico relacionada. */
  conceptId: string;
}

export type Reflection = QuoteReflection | QuestionReflection;

const CVC = (part: 1 | 2, chapter: number) =>
  `https://cvc.cervantes.es/literatura/clasicos/quijote/edicion/parte${part}/cap${String(chapter).padStart(2, "0")}/default.htm`;
const QUIJOTE_SOURCE = "Edición del Instituto Cervantes (Centro Virtual Cervantes)";
const ws = (title: string) => `https://es.wikisource.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
const BOE_CE = "https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229";
const UN_DUDH = "https://www.un.org/es/about-us/universal-declaration-of-human-rights";

export const QUOTES: QuoteReflection[] = [
  {
    kind: "cita",
    id: "quijote-libertad",
    text: "La libertad, Sancho, es uno de los más preciosos dones que a los hombres dieron los cielos.",
    author: "Miguel de Cervantes",
    work: "Don Quijote de la Mancha, segunda parte",
    year: 1615,
    place: "Capítulo LVIII",
    context: "Don Quijote lo dice al salir del palacio de los duques, donde le habían tratado bien pero no se sentía libre.",
    source: { label: QUIJOTE_SOURCE, url: CVC(2, 58) },
    check: "es uno de los más preciosos dones que a los hombres dieron los cielos",
  },
  {
    kind: "cita",
    id: "quijote-aceite",
    text: "La verdad adelgaza y no quiebra, y siempre anda sobre la mentira, como el aceite sobre el agua.",
    author: "Miguel de Cervantes",
    work: "Don Quijote de la Mancha, segunda parte",
    year: 1615,
    place: "Capítulo X",
    context: "El narrador lo dice para justificar que cuenta la historia tal como ocurrió, aunque parezca increíble.",
    source: { label: QUIJOTE_SOURCE, url: CVC(2, 10) },
    check: "siempre anda sobre la mentira, como el aceite sobre el agua",
  },
  {
    kind: "cita",
    id: "gracian-breve",
    text: "Lo bueno, si breve, dos veces bueno; y aun lo malo, si poco, no tan malo.",
    author: "Baltasar Gracián",
    work: "Oráculo manual y arte de prudencia",
    year: 1647,
    place: "Aforismo 105, «No cansar»",
    context: "Gracián aconseja ser breve: decir lo esencial convence más que alargarse.",
    source: { label: "Texto en Wikisource", url: ws("Oráculo manual y arte de prudencia/Aforismos (101-125)") },
    check: "Lo bueno, si breve, dos veces bueno; y aun lo malo, si poco, no tan malo.",
  },
  {
    kind: "cita",
    id: "gracian-credito",
    text: "Piérdese con sola una mentira todo el crédito de la entereza.",
    author: "Baltasar Gracián",
    work: "Oráculo manual y arte de prudencia",
    year: 1647,
    place: "Aforismo 181, «Sin mentir, no decir todas las verdades»",
    context: "Gracián explica que una sola mentira basta para perder la confianza que se ha ganado siendo íntegro.",
    source: { label: "Texto en Wikisource", url: ws("Oráculo manual y arte de prudencia/Aforismos (176-200)") },
    check: "Piérdese con sola una mentira todo el crédito de la entereza.",
  },
  {
    kind: "cita",
    id: "feijoo-vulgo",
    text: "Asentada la conclusión de que la multitud sea regla de la verdad, todos los desaciertos del vulgo se veneran como inspiraciones del Cielo.",
    author: "Benito Jerónimo Feijoo",
    work: "Teatro crítico universal, tomo I",
    year: 1726,
    place: "Discurso «Voz del pueblo»",
    context: "Feijoo critica la idea de que algo es cierto porque lo cree la mayoría.",
    source: { label: "Texto en Wikisource", url: ws("Teatro crítico universal/Voz del pueblo") },
    check:
      "asentada la conclusión de que la multitud sea regla de la verdad, todos los desaciertos del vulgo se veneran como inspiraciones del Cielo",
  },
  {
    kind: "cita",
    id: "cadiz-imprenta",
    text: "Todos los españoles tienen libertad de escribir, imprimir y publicar sus ideas políticas sin necesidad de licencia, revisión o aprobación alguna anterior a la publicación, bajo las restricciones y responsabilidad que establezcan las leyes.",
    author: "Cortes de Cádiz",
    work: "Constitución de 1812",
    year: 1812,
    place: "Artículo 371",
    context: "Reconoce la libertad de imprenta sin censura previa, con la responsabilidad que fijen las leyes.",
    source: { label: "Texto en Wikisource", url: ws("Constitución española de 1812") },
    check: "Todos los españoles tienen libertad de escribir, imprimir y publicar sus ideas políticas sin necesidad de licencia",
  },
  {
    kind: "cita",
    id: "machado-verdad",
    text: "¿Tu verdad? No, la Verdad, y ven conmigo a buscarla. La tuya, guárdatela.",
    author: "Antonio Machado",
    work: "Nuevas canciones, «Proverbios y cantares»",
    year: 1924,
    place: "LXXXV",
    context: "Machado contrapone la verdad de cada uno a la verdad que se busca entre varios.",
    source: { label: "Texto en Wikisource", url: ws("Proverbios y cantares (Nuevas canciones)") },
    check: "¿Tu verdad? No, la Verdad, y ven conmigo a buscarla. La tuya, guárdatela.",
  },
  {
    kind: "cita",
    id: "dudh-1",
    text: "Todos los seres humanos nacen libres e iguales en dignidad y derechos y, dotados como están de razón y conciencia, deben comportarse fraternalmente los unos con los otros.",
    author: "Asamblea General de las Naciones Unidas",
    work: "Declaración Universal de Derechos Humanos",
    year: 1948,
    place: "Artículo 1",
    context: "Es el primer artículo de la Declaración, aprobada en París tras la Segunda Guerra Mundial.",
    source: { label: "Naciones Unidas", url: UN_DUDH },
    check: "Todos los seres humanos nacen libres e iguales en dignidad y derechos",
  },
  {
    kind: "cita",
    id: "dudh-19",
    text: "Todo individuo tiene derecho a la libertad de opinión y de expresión; este derecho incluye el de no ser molestado a causa de sus opiniones, el de investigar y recibir informaciones y opiniones, y el de difundirlas, sin limitación de fronteras, por cualquier medio de expresión.",
    author: "Asamblea General de las Naciones Unidas",
    work: "Declaración Universal de Derechos Humanos",
    year: 1948,
    place: "Artículo 19",
    context: "Protege tanto expresar opiniones como buscar y recibir información.",
    source: { label: "Naciones Unidas", url: UN_DUDH },
    check: "el de investigar y recibir informaciones y opiniones, y el de difundirlas, sin limitación de fronteras",
  },
  {
    kind: "cita",
    id: "ce-1",
    text: "España se constituye en un Estado social y democrático de Derecho, que propugna como valores superiores de su ordenamiento jurídico la libertad, la justicia, la igualdad y el pluralismo político.",
    author: "Cortes Generales",
    work: "Constitución española",
    year: 1978,
    place: "Artículo 1.1",
    context: "Es el primer artículo de la Constitución vigente.",
    source: { label: "Texto consolidado en el BOE", url: BOE_CE },
    check: "España se constituye en un Estado social y democrático de Derecho",
  },
  {
    kind: "cita",
    id: "ce-14",
    text: "Los españoles son iguales ante la ley, sin que pueda prevalecer discriminación alguna por razón de nacimiento, raza, sexo, religión, opinión o cualquier otra condición o circunstancia personal o social.",
    author: "Cortes Generales",
    work: "Constitución española",
    year: 1978,
    place: "Artículo 14",
    context: "Abre el capítulo de los derechos y libertades.",
    source: { label: "Texto consolidado en el BOE", url: BOE_CE },
    check: "Los españoles son iguales ante la ley, sin que pueda prevalecer discriminación alguna",
  },
  {
    kind: "cita",
    id: "ce-20",
    text: "Se reconocen y protegen los derechos: […] a comunicar o recibir libremente información veraz por cualquier medio de difusión.",
    author: "Cortes Generales",
    work: "Constitución española",
    year: 1978,
    place: "Artículo 20.1 d)",
    context: "Junto a la libertad de expresar opiniones (apartado a), protege el derecho a dar y recibir información veraz.",
    source: { label: "Texto consolidado en el BOE", url: BOE_CE },
    check: "A comunicar o recibir libremente información veraz por cualquier medio de difusión.",
  },
];

export const QUESTIONS: QuestionReflection[] = [
  {
    kind: "pregunta",
    id: "p-confirmacion",
    conceptId: "confirmacion",
    text: "Si un dato confirma justo lo que ya pensabas, ¿lo comprobarías con el mismo cuidado que uno que te lleva la contraria?",
  },
  {
    kind: "pregunta",
    id: "p-cambiar",
    conceptId: "razonamiento-motivado",
    text: "¿Cuándo fue la última vez que cambiaste de opinión por un dato? ¿Qué te convenció?",
  },
  {
    kind: "pregunta",
    id: "p-duplicado",
    conceptId: "tasa-base",
    text: "Un titular dice que algo «se ha duplicado». ¿Qué necesitas saber para entender si es mucho o poco?",
  },
  {
    kind: "pregunta",
    id: "p-mayoria",
    conceptId: "mayoria",
    text: "Si muchísima gente comparte una noticia, ¿eso la hace más probable de ser cierta?",
  },
  {
    kind: "pregunta",
    id: "p-persona",
    conceptId: "ad-hominem",
    text: "Cuando alguien critica a una persona en lugar de su argumento, ¿qué queda del argumento?",
  },
  {
    kind: "pregunta",
    id: "p-repeticion",
    conceptId: "verdad-ilusoria",
    text: "¿Te parece más cierto algo que has oído muchas veces? ¿Por qué podría pasar?",
  },
  {
    kind: "pregunta",
    id: "p-foto",
    conceptId: "contexto-falso",
    text: "Una foto real puede contar una historia falsa. ¿Qué preguntarías antes de compartirla?",
  },
  { kind: "pregunta", id: "p-dos-opciones", conceptId: "falso-dilema", text: "Si solo te dan dos opciones, ¿hay de verdad solo dos?" },
  {
    kind: "pregunta",
    id: "p-causa",
    conceptId: "post-hoc",
    text: "Que una cosa ocurra después de otra, ¿significa que la primera causó la segunda?",
  },
  {
    kind: "pregunta",
    id: "p-experto",
    conceptId: "autoridad",
    text: "¿Es experta esa persona en el tema concreto del que habla, o en otro distinto?",
  },
  { kind: "pregunta", id: "p-eje", conceptId: "grafico-enganoso", text: "Un gráfico impresiona. ¿Dónde empieza el eje vertical?" },
  {
    kind: "pregunta",
    id: "p-cambiar-opinion",
    conceptId: "punto-ciego",
    text: "¿Qué tendrías que ver para cambiar de opinión sobre algo que defiendes?",
  },
  {
    kind: "pregunta",
    id: "p-emocion",
    conceptId: "miedo",
    text: "Si un mensaje te da miedo o rabia, ¿te deja tiempo para pensar antes de compartirlo?",
  },
  {
    kind: "pregunta",
    id: "p-otro",
    conceptId: "hombre-de-paja",
    text: "¿Describes las ideas de quien piensa distinto como las describiría esa persona?",
  },
  { kind: "pregunta", id: "p-caso", conceptId: "disponibilidad", text: "Un caso que te impresiona, ¿dice lo frecuente que es algo?" },
  { kind: "pregunta", id: "p-medio", conceptId: "punto-medio", text: "Entre dos posturas, ¿el punto intermedio es siempre el correcto?" },
  {
    kind: "pregunta",
    id: "p-titular",
    conceptId: "titular-enganoso",
    text: "Si el titular y la noticia no dicen lo mismo, ¿con cuál se queda quien solo lee el titular?",
  },
];

/** Citas y preguntas alternadas (cuando se acaban las citas, siguen las preguntas que quedan). */
export const REFLECTIONS: Reflection[] = Array.from({ length: Math.max(QUOTES.length, QUESTIONS.length) }).flatMap((_, i) =>
  [QUOTES[i], QUESTIONS[i]].filter((r): r is Reflection => r !== undefined),
);

/** Reflexión de una fecha «AAAA-MM-DD»: la misma para todo el mundo ese día. */
export function reflectionForDate(isoDate: string, items: Reflection[] = REFLECTIONS): Reflection {
  const [y = 1970, m = 1, d = 1] = isoDate.split("-").map(Number);
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return items[((day % items.length) + items.length) % items.length]!;
}

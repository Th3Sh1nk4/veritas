/**
 * Biblioteca de VERITAS: obras fundamentales seleccionadas.
 *
 * Criterios de selección (documentados en docs/SOURCES.md):
 * - Obras de referencia de su campo, citadas habitualmente en la enseñanza.
 * - Pluralidad: se incluyen obras que se responden entre sí (Burke y Paine, Marx y Hayek,
 *   Rawls y Nozick). Que una obra esté aquí no significa que VERITAS comparta sus ideas.
 * - Las descripciones explican de qué trata cada obra, sin valorarla.
 * - El año se contrasta con Wikidata (fuente principal para el año) y con Open Library, cuyo
 *   «primer año de publicación» falla a menudo en los clásicos (p. ej. 1644 para el Discurso del
 *   método, que es de 1637). Comprobación: src/library.verify.test.ts (2026-12-03).
 * - Sin identificador de Wikidata: Montesquieu (año coincidente con Open Library) y Tocqueville
 *   (año coincidente con Open Library y con la edición de 1835 en Wikidata).
 */

export type LibraryCategory = "democracia" | "ciencia" | "pensamiento" | "literatura";

export const CATEGORY_LABEL: Record<LibraryCategory, { title: string; intro: string }> = {
  democracia: {
    title: "Libertad, democracia y poder",
    intro: "Cómo se organiza el poder, qué límites debe tener y qué derechos protege. Incluye autores que se respondieron entre sí.",
  },
  ciencia: {
    title: "Ciencia y método",
    intro: "Cómo se construye el conocimiento científico y cómo cambia.",
  },
  pensamiento: {
    title: "Pensamiento crítico y uso de datos",
    intro: "Cómo razonamos, en qué nos equivocamos y cómo leer bien las cifras.",
  },
  literatura: {
    title: "Novelas que advierten",
    intro: "Ficción sobre la manipulación de la información y el control de las ideas.",
  },
};

export interface LibraryBook {
  id: string;
  /** Título habitual en español. */
  title: string;
  /** Título original, si es distinto. */
  originalTitle?: string;
  author: string;
  /** Apellido para localizar la obra en el catálogo. */
  authorKey: string;
  /** Título con el que se busca en Open Library (normalmente el original o el inglés). */
  searchTitle: string;
  /** Año de la primera publicación (comprobado en Wikidata cuando la obra tiene identificador). */
  year: number;
  yearNote?: string;
  /** Identificador de la obra en Wikidata. */
  wikidata?: string;
  category: LibraryCategory;
  about: string;
}

export const LIBRARY: LibraryBook[] = [
  // Libertad, democracia y poder
  { id: "locke-gobierno", wikidata: "Q231949", title: "Dos tratados sobre el gobierno civil", originalTitle: "Two Treatises of Government", author: "John Locke", authorKey: "Locke", searchTitle: "Two Treatises of Government", year: 1690, category: "democracia", about: "Sostiene que el poder político nace del consentimiento de los gobernados y debe proteger la vida, la libertad y la propiedad." },
  { id: "montesquieu-leyes", title: "Del espíritu de las leyes", originalTitle: "De l'esprit des lois", author: "Montesquieu", authorKey: "Montesquieu", searchTitle: "De l'esprit des lois", year: 1748, category: "democracia", about: "Estudia las formas de gobierno y propone separar los poderes legislativo, ejecutivo y judicial para evitar abusos." },
  { id: "rousseau-contrato", wikidata: "Q190126", title: "El contrato social", originalTitle: "Du contrat social", author: "Jean-Jacques Rousseau", authorKey: "Rousseau", searchTitle: "Du contrat social", year: 1762, category: "democracia", about: "Plantea que la autoridad legítima procede de un pacto entre ciudadanos y de la «voluntad general»." },
  { id: "burke-reflexiones", wikidata: "Q2287584", title: "Reflexiones sobre la Revolución en Francia", originalTitle: "Reflections on the Revolution in France", author: "Edmund Burke", authorKey: "Burke", searchTitle: "Reflections on the Revolution in France", year: 1790, category: "democracia", about: "Crítica de la Revolución francesa que defiende el cambio gradual y el valor de las instituciones heredadas." },
  { id: "paine-derechos", wikidata: "Q979108", title: "Los derechos del hombre", originalTitle: "Rights of Man", author: "Thomas Paine", authorKey: "Paine", searchTitle: "Rights of Man", year: 1791, category: "democracia", about: "Respuesta a Burke que defiende la Revolución francesa y los derechos naturales frente a la monarquía hereditaria." },
  { id: "wollstonecraft-vindicacion", wikidata: "Q300646", title: "Vindicación de los derechos de la mujer", originalTitle: "A Vindication of the Rights of Woman", author: "Mary Wollstonecraft", authorKey: "Wollstonecraft", searchTitle: "A Vindication of the Rights of Woman", year: 1792, category: "democracia", about: "Defiende que las mujeres deben recibir la misma educación que los hombres y participar como ciudadanas." },
  { id: "tocqueville-democracia", title: "La democracia en América", originalTitle: "De la démocratie en Amérique", author: "Alexis de Tocqueville", authorKey: "Tocqueville", searchTitle: "De la démocratie en Amérique", year: 1835, category: "democracia", about: "Analiza la democracia de Estados Unidos, sus virtudes y riesgos, como la «tiranía de la mayoría»." },
  { id: "marx-manifiesto", wikidata: "Q40591", title: "Manifiesto del Partido Comunista", originalTitle: "Manifest der Kommunistischen Partei", author: "Karl Marx y Friedrich Engels", authorKey: "Marx", searchTitle: "Manifest der Kommunistischen Partei", year: 1848, category: "democracia", about: "Presenta la historia como una lucha de clases y propone la abolición de la propiedad privada de los medios de producción." },
  { id: "mill-libertad", wikidata: "Q1055881", title: "Sobre la libertad", originalTitle: "On Liberty", author: "John Stuart Mill", authorKey: "Mill", searchTitle: "On Liberty", year: 1859, category: "democracia", about: "Defiende que la sociedad solo puede limitar la libertad de una persona para evitar daños a otros, y argumenta a favor de la libertad de expresión." },
  { id: "arenal-mujer", wikidata: "Q19451541", title: "La mujer del porvenir", author: "Concepción Arenal", authorKey: "Arenal", searchTitle: "La mujer del porvenir", year: 1869, category: "democracia", about: "Rebate las ideas de la época sobre la inferioridad de la mujer y reclama su acceso a la educación y al trabajo." },
  { id: "ortega-rebelion", wikidata: "Q968914", title: "La rebelión de las masas", author: "José Ortega y Gasset", authorKey: "Ortega", searchTitle: "La rebelión de las masas", year: 1929, category: "democracia", about: "Ensayo sobre el ascenso del «hombre masa» en la sociedad del siglo XX y sus consecuencias para la vida pública." },
  { id: "hayek-servidumbre", wikidata: "Q1638194", title: "Camino de servidumbre", originalTitle: "The Road to Serfdom", author: "Friedrich A. Hayek", authorKey: "Hayek", searchTitle: "The Road to Serfdom", year: 1944, category: "democracia", about: "Advierte de que la planificación centralizada de la economía puede conducir a la pérdida de libertades." },
  { id: "popper-sociedad", wikidata: "Q1066598", title: "La sociedad abierta y sus enemigos", originalTitle: "The Open Society and Its Enemies", author: "Karl Popper", authorKey: "Popper", searchTitle: "The Open Society and Its Enemies", year: 1945, category: "democracia", about: "Critica las filosofías que justifican sociedades cerradas y defiende la democracia como forma de corregir errores sin violencia." },
  { id: "arendt-totalitarismo", wikidata: "Q1327843", title: "Los orígenes del totalitarismo", originalTitle: "The Origins of Totalitarianism", author: "Hannah Arendt", authorKey: "Arendt", searchTitle: "The Origins of Totalitarianism", year: 1951, category: "democracia", about: "Estudia el antisemitismo, el imperialismo y los regímenes nazi y estalinista para explicar cómo surgió el totalitarismo." },
  { id: "rawls-justicia", wikidata: "Q300588", title: "Teoría de la justicia", originalTitle: "A Theory of Justice", author: "John Rawls", authorKey: "Rawls", searchTitle: "A Theory of Justice", year: 1971, category: "democracia", about: "Propone elegir los principios de justicia sin saber qué lugar ocuparíamos en la sociedad (el «velo de ignorancia»)." },
  { id: "nozick-anarquia", wikidata: "Q486385", title: "Anarquía, Estado y utopía", originalTitle: "Anarchy, State, and Utopia", author: "Robert Nozick", authorKey: "Nozick", searchTitle: "Anarchy, State, and Utopia", year: 1974, category: "democracia", about: "Respuesta a Rawls que defiende un Estado mínimo limitado a proteger derechos y contratos." },

  // Ciencia y método
  { id: "galileo-dialogo", wikidata: "Q1768303", title: "Diálogo sobre los dos máximos sistemas del mundo", originalTitle: "Dialogo sopra i due massimi sistemi del mondo", author: "Galileo Galilei", authorKey: "Galilei", searchTitle: "Dialogo sopra i due massimi sistemi del mondo", year: 1632, category: "ciencia", about: "Compara el sistema de Ptolomeo, con la Tierra en el centro, y el de Copérnico, con el Sol en el centro, mediante la observación y el razonamiento." },
  { id: "descartes-metodo", wikidata: "Q731224", title: "Discurso del método", originalTitle: "Discours de la méthode", author: "René Descartes", authorKey: "Descartes", searchTitle: "Discours de la méthode", year: 1637, category: "ciencia", about: "Propone dudar de todo lo que no sea evidente y avanzar con reglas ordenadas para llegar a conocimientos seguros." },
  { id: "darwin-origen", wikidata: "Q20124", title: "El origen de las especies", originalTitle: "On the Origin of Species", author: "Charles Darwin", authorKey: "Darwin", searchTitle: "On the Origin of Species", year: 1859, category: "ciencia", about: "Expone, con numerosas observaciones, la teoría de la evolución de las especies por selección natural." },
  { id: "cajal-reglas", wikidata: "Q18747766", title: "Reglas y consejos sobre investigación científica", author: "Santiago Ramón y Cajal", authorKey: "Cajal", searchTitle: "Reglas y consejos sobre investigación científica", year: 1899, category: "ciencia", about: "Consejos prácticos del premio Nobel español para quienes empiezan a investigar: constancia, método y humildad ante los datos." },
  { id: "popper-logica", wikidata: "Q1868040", title: "La lógica de la investigación científica", originalTitle: "Logik der Forschung", author: "Karl Popper", authorKey: "Popper", searchTitle: "The Logic of Scientific Discovery", year: 1934, category: "ciencia", about: "Defiende que una teoría es científica si puede ser refutada por la experiencia (criterio de falsabilidad)." },
  { id: "kuhn-revoluciones", wikidata: "Q951060", title: "La estructura de las revoluciones científicas", originalTitle: "The Structure of Scientific Revolutions", author: "Thomas S. Kuhn", authorKey: "Kuhn", searchTitle: "The Structure of Scientific Revolutions", year: 1962, category: "ciencia", about: "Describe cómo la ciencia alterna periodos de «ciencia normal» con cambios de paradigma." },
  { id: "sagan-demonios", wikidata: "Q2482106", title: "El mundo y sus demonios", originalTitle: "The Demon-Haunted World", author: "Carl Sagan", authorKey: "Sagan", searchTitle: "The Demon-Haunted World", year: 1995, category: "ciencia", about: "Defiende el pensamiento científico frente a la pseudociencia y ofrece herramientas para detectar engaños." },

  // Pensamiento crítico y uso de datos
  { id: "feijoo-teatro", wikidata: "Q5813751", title: "Teatro crítico universal", author: "Benito Jerónimo Feijoo", authorKey: "Feijoo", searchTitle: "Teatro crítico universal", year: 1726, yearNote: "primer tomo; nueve tomos hasta 1740", category: "pensamiento", about: "Serie de ensayos que combaten supersticiones y errores comunes de su tiempo con la razón y la experiencia." },
  { id: "hume-entendimiento", wikidata: "Q1306656", title: "Investigación sobre el entendimiento humano", originalTitle: "An Enquiry Concerning Human Understanding", author: "David Hume", authorKey: "Hume", searchTitle: "An Enquiry Concerning Human Understanding", year: 1748, category: "pensamiento", about: "Examina los límites del conocimiento humano y advierte de que las creencias deben ajustarse a las pruebas." },
  { id: "huff-estadisticas", wikidata: "Q3854758", title: "Cómo mentir con estadísticas", originalTitle: "How to Lie with Statistics", author: "Darrell Huff", authorKey: "Huff", searchTitle: "How to Lie with Statistics", year: 1954, category: "pensamiento", about: "Muestra con ejemplos sencillos cómo los gráficos y las cifras pueden engañar sin ser falsos." },
  { id: "kahneman-pensar", wikidata: "Q983718", title: "Pensar rápido, pensar despacio", originalTitle: "Thinking, Fast and Slow", author: "Daniel Kahneman", authorKey: "Kahneman", searchTitle: "Thinking, Fast and Slow", year: 2011, category: "pensamiento", about: "Explica los dos modos de pensar, el rápido e intuitivo y el lento y deliberado, y los sesgos que provoca el primero." },
  { id: "rosling-factfulness", wikidata: "Q55611401", title: "Factfulness", author: "Hans Rosling, Ola Rosling y Anna Rosling Rönnlund", authorKey: "Rosling", searchTitle: "Factfulness", year: 2018, category: "pensamiento", about: "Muestra con datos que solemos tener una visión del mundo más negativa de lo que indican las estadísticas, y por qué." },

  // Novelas que advierten
  { id: "huxley-mundo", wikidata: "Q191949", title: "Un mundo feliz", originalTitle: "Brave New World", author: "Aldous Huxley", authorKey: "Huxley", searchTitle: "Brave New World", year: 1932, category: "literatura", about: "Una sociedad controlada mediante el placer, el consumo y el condicionamiento desde el nacimiento." },
  { id: "orwell-1984", wikidata: "Q208460", title: "1984", originalTitle: "Nineteen Eighty-Four", author: "George Orwell", authorKey: "Orwell", searchTitle: "Nineteen Eighty-Four", year: 1949, category: "literatura", about: "Un Estado que vigila a todos y reescribe la historia y el lenguaje para controlar lo que se puede pensar." },
  { id: "bradbury-fahrenheit", wikidata: "Q202009", title: "Fahrenheit 451", author: "Ray Bradbury", authorKey: "Bradbury", searchTitle: "Fahrenheit 451", year: 1953, category: "literatura", about: "Una sociedad en la que los bomberos queman libros para que nadie piense por su cuenta." },
];

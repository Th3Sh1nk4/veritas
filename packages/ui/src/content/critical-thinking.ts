/**
 * Contenido de Pensamiento crítico.
 *
 * Reglas:
 * - Cada entrada cita al menos una obra publicada (REFERENCES). No se cita nada que no exista.
 * - Los EJEMPLOS Y EJERCICIOS SON INVENTADOS para practicar: no reproducen declaraciones reales ni
 *   aluden a partidos, medios o personas concretas.
 * - Se indican los matices: muchas de estas formas de argumentar no son siempre erróneas.
 */

export type ReferenceId = keyof typeof REFERENCES;

export interface Reference {
  authors: string;
  year: number;
  title: string;
  where: string;
}

export const REFERENCES = {
  walton2008: { authors: "Walton, D.", year: 2008, title: "Informal Logic: A Pragmatic Approach (2.ª ed.)", where: "Cambridge University Press" },
  walton1998: { authors: "Walton, D.", year: 1998, title: "Ad Hominem Arguments", where: "University of Alabama Press" },
  walton1997: { authors: "Walton, D.", year: 1997, title: "Appeal to Expert Opinion", where: "Penn State University Press" },
  walton1999: { authors: "Walton, D.", year: 1999, title: "Appeal to Popular Opinion", where: "Penn State University Press" },
  walton1992: { authors: "Walton, D.", year: 1992, title: "Slippery Slope Arguments", where: "Clarendon Press (Oxford)" },
  walton2000: { authors: "Walton, D.", year: 2000, title: "Scare Tactics: Arguments that Appeal to Fear and Threat", where: "Kluwer Academic" },
  weston: { authors: "Weston, A.", year: 1987, title: "A Rulebook for Arguments (en español: Las claves de la argumentación, Ariel)", where: "Hackett Publishing" },
  boykoff2004: { authors: "Boykoff, M. T. y Boykoff, J. M.", year: 2004, title: "Balance as bias: global warming and the US prestige press", where: "Global Environmental Change, 14(2), 125-136" },
  tk1973: { authors: "Tversky, A. y Kahneman, D.", year: 1973, title: "Availability: A heuristic for judging frequency and probability", where: "Cognitive Psychology, 5(2), 207-232" },
  kt1973: { authors: "Kahneman, D. y Tversky, A.", year: 1973, title: "On the psychology of prediction", where: "Psychological Review, 80(4), 237-251" },
  tk1974: { authors: "Tversky, A. y Kahneman, D.", year: 1974, title: "Judgment under Uncertainty: Heuristics and Biases", where: "Science, 185(4157), 1124-1131" },
  tk1981: { authors: "Tversky, A. y Kahneman, D.", year: 1981, title: "The framing of decisions and the psychology of choice", where: "Science, 211(4481), 453-458" },
  kahneman2011: { authors: "Kahneman, D.", year: 2011, title: "Thinking, Fast and Slow (en español: Pensar rápido, pensar despacio, Debate)", where: "Farrar, Straus and Giroux" },
  nickerson1998: { authors: "Nickerson, R. S.", year: 1998, title: "Confirmation bias: A ubiquitous phenomenon in many guises", where: "Review of General Psychology, 2(2), 175-220" },
  kruger1999: { authors: "Kruger, J. y Dunning, D.", year: 1999, title: "Unskilled and unaware of it", where: "Journal of Personality and Social Psychology, 77(6), 1121-1134" },
  hasher1977: { authors: "Hasher, L., Goldstein, D. y Toppino, T.", year: 1977, title: "Frequency and the conference of referential validity", where: "Journal of Verbal Learning and Verbal Behavior, 16(1), 107-112" },
  kunda1990: { authors: "Kunda, Z.", year: 1990, title: "The case for motivated reasoning", where: "Psychological Bulletin, 108(3), 480-498" },
  pronin2002: { authors: "Pronin, E., Lin, D. Y. y Ross, L.", year: 2002, title: "The bias blind spot: Perceptions of bias in self versus others", where: "Personality and Social Psychology Bulletin, 28(3), 369-381" },
  asch1956: { authors: "Asch, S. E.", year: 1956, title: "Studies of independence and conformity: A minority of one against a unanimous majority", where: "Psychological Monographs, 70(9), 1-70" },
  wardle2017: { authors: "Wardle, C. y Derakhshan, H.", year: 2017, title: "Information Disorder: Toward an interdisciplinary framework for research and policy making", where: "Consejo de Europa" },
  roozenbeek2019: { authors: "Roozenbeek, J. y van der Linden, S.", year: 2019, title: "Fake news game confers psychological resistance against online misinformation", where: "Palgrave Communications, 5, 65" },
  diethelm2009: { authors: "Diethelm, P. y McKee, M.", year: 2009, title: "Denialism: what is it and how should scientists respond?", where: "European Journal of Public Health, 19(1), 2-4" },
  cook2017: { authors: "Cook, J., Lewandowsky, S. y Ecker, U. K. H.", year: 2017, title: "Neutralizing misinformation through inoculation", where: "PLOS ONE, 12(5), e0175799" },
  tufte1983: { authors: "Tufte, E. R.", year: 1983, title: "The Visual Display of Quantitative Information", where: "Graphics Press" },
  huff1954: { authors: "Huff, D.", year: 1954, title: "How to Lie with Statistics (en español: Cómo mentir con estadísticas)", where: "W. W. Norton" },
  wineburg2019: { authors: "Wineburg, S. y McGrew, S.", year: 2019, title: "Lateral reading and the nature of expertise", where: "Teachers College Record, 121(11)" },
  wineburg2023: { authors: "Wineburg, S. y Caulfield, M.", year: 2023, title: "Verified: How to Think Straight, Get Duped Less, and Make Better Decisions about What to Believe Online", where: "University of Chicago Press" },
} satisfies Record<string, Reference>;

export type ConceptKind = "falacia" | "sesgo" | "manipulacion";

export const KIND_LABEL: Record<ConceptKind, { singular: string; plural: string; intro: string }> = {
  falacia: {
    singular: "Falacia",
    plural: "Falacias",
    intro: "Errores de razonamiento: el argumento parece convincente, pero la conclusión no se sigue de lo que se dice.",
  },
  sesgo: {
    singular: "Sesgo",
    plural: "Sesgos cognitivos",
    intro: "Atajos de la mente que nos afectan a todos, también a quienes verifican. Conocerlos no nos libra de ellos, pero ayuda a frenarlos.",
  },
  manipulacion: {
    singular: "Técnica de manipulación",
    plural: "Técnicas de manipulación",
    intro: "Formas habituales de engañar con información: a menudo usan datos o imágenes reales presentados de forma tramposa.",
  },
};

export interface Concept {
  id: string;
  kind: ConceptKind;
  name: string;
  /** Otros nombres con los que se conoce. */
  aka?: string[];
  summary: string;
  /** Ejemplo inventado para ilustrar. */
  example: string;
  detect: string[];
  respond: string;
  /** Cuándo NO es un error, o qué se discute sobre ello. */
  nuance?: string;
  refs: ReferenceId[];
  tool?: { href: string; label: string };
}

export const CONCEPTS: Concept[] = [
  // ------------------------------------------------------------------------------------------
  // Falacias
  // ------------------------------------------------------------------------------------------
  {
    id: "ad-hominem",
    kind: "falacia",
    name: "Ataque a la persona",
    aka: ["Ad hominem"],
    summary: "Se rechaza una afirmación atacando a quien la hace en lugar de examinar lo que dice.",
    example: "«No hagas caso de su estudio sobre el tráfico: ese ingeniero ni siquiera es de aquí».",
    detect: ["La respuesta habla de la persona (su vida, su origen, su carácter) y no de los datos.", "Si otra persona dijera lo mismo, la crítica desaparecería."],
    respond: "Separa a la persona de la afirmación: ¿qué pruebas aporta y son correctas?",
    nuance: "Señalar un conflicto de intereses real (por ejemplo, que quien firma un estudio lo ha pagado la empresa evaluada) es pertinente: no prueba que mienta, pero justifica revisar con más cuidado.",
    refs: ["walton1998", "walton2008"],
  },
  {
    id: "y-tu-mas",
    kind: "falacia",
    name: "«Y tú más»",
    aka: ["Tu quoque", "Whataboutism"],
    summary: "Se responde a una crítica señalando que quien critica (o los suyos) hizo algo parecido, sin contestar a la crítica.",
    example: "«¿Que nuestra concejalía gastó de más? Pues la anterior gastó todavía más».",
    detect: ["La respuesta cambia el foco a otra persona o grupo.", "La pregunta original queda sin responder."],
    respond: "Las dos cosas pueden ser ciertas a la vez. Pide que se responda a la crítica original y, si interesa, analiza la otra por separado.",
    nuance: "Comparar con otros casos es legítimo cuando se pregunta si algo es habitual o excepcional; deja de serlo cuando sustituye a la respuesta.",
    refs: ["walton1998"],
  },
  {
    id: "hombre-de-paja",
    kind: "falacia",
    name: "Hombre de paja",
    aka: ["Espantapájaros"],
    summary: "Se deforma o exagera lo que alguien ha dicho para rebatir una versión más fácil de atacar.",
    example: "—Deberíamos revisar el presupuesto de las fiestas. —O sea, que quieres prohibir las fiestas del pueblo.",
    detect: ["La versión criticada es más extrema que la original.", "Busca la frase literal: ¿dijo eso realmente?"],
    respond: "Vuelve a la afirmación original, con sus palabras exactas, y discute esa.",
    refs: ["walton2008", "weston"],
  },
  {
    id: "falso-dilema",
    kind: "falacia",
    name: "Falso dilema",
    aka: ["Falsa disyuntiva", "Blanco o negro"],
    summary: "Se presentan solo dos opciones cuando existen más.",
    example: "«O apruebas esta ley tal como está, o estás a favor de que la gente pase frío este invierno».",
    detect: ["Aparece «o… o…» con opciones extremas.", "Faltan alternativas intermedias o distintas."],
    respond: "Pregunta qué otras opciones hay y por qué se han descartado.",
    refs: ["weston", "walton2008"],
  },
  {
    id: "pendiente-resbaladiza",
    kind: "falacia",
    name: "Pendiente resbaladiza",
    summary: "Se afirma que un primer paso llevará inevitablemente a una cadena de consecuencias cada vez peores, sin justificar cada eslabón.",
    example: "«Si hoy permitimos que las terrazas cierren a medianoche, mañana estarán abiertas toda la noche y el barrio será inhabitable».",
    detect: ["Una cadena de «y entonces…» sin pruebas de cada paso.", "El resultado final es catastrófico."],
    respond: "Pide pruebas de cada paso de la cadena, no solo del primero.",
    nuance: "No siempre es una falacia: si hay datos de que un paso suele llevar al siguiente (por ejemplo, un precedente comprobado), el argumento puede ser razonable.",
    refs: ["walton1992"],
  },
  {
    id: "autoridad",
    kind: "falacia",
    name: "Falsa autoridad",
    aka: ["Ad verecundiam"],
    summary: "Se da algo por cierto porque lo dice alguien con fama o prestigio, aunque no sea experto en ese tema o los expertos no estén de acuerdo.",
    example: "«Un actor muy conocido dice que este suplemento cura el insomnio, así que funciona».",
    detect: ["¿Es experto en este tema concreto?", "¿Qué dice la mayoría de los especialistas y los estudios publicados?"],
    respond: "Busca qué dicen las fuentes especializadas, no solo una persona.",
    nuance: "Confiar en especialistas es razonable: lo erróneo es apelar a alguien que no lo es en ese tema, o a uno solo frente al consenso.",
    refs: ["walton1997"],
  },
  {
    id: "mayoria",
    kind: "falacia",
    name: "Apelación a la mayoría",
    aka: ["Ad populum"],
    summary: "Se da algo por cierto porque mucha gente lo cree o lo hace.",
    example: "«Este vídeo tiene dos millones de visitas; no puede ser falso».",
    detect: ["El argumento es la popularidad, el número de seguidores o de compartidos.", "No se aportan pruebas sobre el hecho en sí."],
    respond: "La popularidad mide el alcance, no la veracidad. Pregunta por las pruebas.",
    refs: ["walton1999"],
  },
  {
    id: "post-hoc",
    kind: "falacia",
    name: "Después de, luego a causa de",
    aka: ["Post hoc", "Correlación no es causalidad"],
    summary: "Se concluye que una cosa causó otra solo porque ocurrió antes o porque ambas van juntas.",
    example: "«Desde que pusieron el nuevo semáforo han bajado los accidentes: el semáforo los ha reducido».",
    detect: ["Solo se dan dos hechos en orden temporal.", "No se comparan otros lugares ni se descartan otras causas (obras, menos tráfico, otra norma…)."],
    respond: "Pregunta qué más cambió a la vez y si hay comparación con un caso parecido sin ese cambio.",
    nuance: "Que dos cosas vayan juntas puede ser una pista para investigar; para afirmar la causa hacen falta más pruebas.",
    refs: ["walton2008", "huff1954"],
  },
  {
    id: "generalizacion",
    kind: "falacia",
    name: "Generalización apresurada",
    summary: "Se saca una conclusión general a partir de muy pocos casos o de casos poco representativos.",
    example: "«Mi abuelo fumó toda la vida y llegó a los 95: fumar no es tan perjudicial».",
    detect: ["La prueba es una anécdota o unos pocos casos.", "Los casos no se han elegido al azar."],
    respond: "Pregunta qué dicen los datos de muchas personas, no de unas pocas.",
    refs: ["weston", "walton2008"],
  },
  {
    id: "pista-falsa",
    kind: "falacia",
    name: "Pista falsa",
    aka: ["Cortina de humo", "Red herring"],
    summary: "Se introduce un tema distinto para desviar la atención de la cuestión que se discute.",
    example: "—¿Por qué se ha retrasado la obra del hospital? —Lo importante es que este año hemos batido el récord de turistas.",
    detect: ["La respuesta no tiene que ver con la pregunta.", "El nuevo tema suele ser emotivo o positivo para quien responde."],
    respond: "Reconoce el otro tema, pero vuelve a la pregunta inicial.",
    refs: ["walton2008"],
  },
  {
    id: "peticion-de-principio",
    kind: "falacia",
    name: "Petición de principio",
    aka: ["Razonamiento circular"],
    summary: "La conclusión ya está dada por supuesta en las premisas.",
    example: "«Este periódico es fiable porque lo dice el propio periódico, que es fiable».",
    detect: ["La prueba y la conclusión dicen lo mismo con otras palabras.", "No hay ninguna información independiente."],
    respond: "Pide una prueba que no dependa de la conclusión.",
    refs: ["walton2008", "weston"],
  },
  {
    id: "miedo",
    kind: "falacia",
    name: "Apelación al miedo",
    aka: ["Ad baculum", "Alarmismo"],
    summary: "Se busca convencer provocando miedo en lugar de aportar pruebas de que el peligro es real y de su tamaño.",
    example: "«Si no compartes esto, tu familia correrá peligro esta misma noche».",
    detect: ["Mensajes con urgencia extrema y amenazas vagas.", "Falta el dato: ¿cuánta gente, dónde, según quién?"],
    respond: "Para y busca el dato: ¿qué fuente oficial o independiente confirma el riesgo?",
    nuance: "Advertir de un riesgo real con datos no es una falacia: lo es usar el miedo en lugar de las pruebas.",
    refs: ["walton2000"],
  },
  {
    id: "punto-medio",
    kind: "falacia",
    name: "Falso punto medio",
    aka: ["Falso equilibrio", "Argumento de moderación"],
    summary: "Se supone que la verdad está a mitad de camino entre dos posturas, o se presentan como equivalentes dos posturas con pruebas muy desiguales.",
    example: "Un programa enfrenta a una climatóloga y a un aficionado sin formación como si sus opiniones sobre el clima tuvieran el mismo respaldo.",
    detect: ["Se da el mismo espacio a posturas con pruebas muy distintas.", "No se dice qué apoyo tiene cada una."],
    respond: "Pregunta qué pruebas sostienen cada postura. La imparcialidad está en el método, no en repartir la razón.",
    refs: ["boykoff2004"],
  },

  // ------------------------------------------------------------------------------------------
  // Sesgos cognitivos
  // ------------------------------------------------------------------------------------------
  {
    id: "confirmacion",
    kind: "sesgo",
    name: "Sesgo de confirmación",
    summary: "Tendemos a buscar, recordar y creer más la información que confirma lo que ya pensamos.",
    example: "Marta está convencida de que su barrio es el más ruidoso y solo se fija en las noches con ruido, no en las tranquilas.",
    detect: ["¿Has buscado también información que pueda contradecirte?", "¿Aceptarías esta prueba igual si dijera lo contrario?"],
    respond: "Busca a propósito la mejor versión de la postura contraria y qué la apoya.",
    refs: ["nickerson1998"],
  },
  {
    id: "razonamiento-motivado",
    kind: "sesgo",
    name: "Razonamiento motivado",
    summary: "Cuando queremos que algo sea cierto, examinamos con menos exigencia las pruebas a favor y con más las pruebas en contra.",
    example: "Un aficionado acepta sin dudar un rumor que favorece a su equipo y exige pruebas exhaustivas para uno que lo perjudica.",
    detect: ["¿Cambiaría mi exigencia si la noticia afectara a «los otros»?", "¿Me alegra o me molesta esta noticia antes de comprobarla?"],
    respond: "Aplica el mismo nivel de exigencia a todas las afirmaciones, te gusten o no.",
    refs: ["kunda1990"],
  },
  {
    id: "disponibilidad",
    kind: "sesgo",
    name: "Heurística de disponibilidad",
    summary: "Juzgamos lo frecuente que es algo según la facilidad con la que nos vienen ejemplos a la cabeza.",
    example: "Tras ver varios robos en las noticias en una semana, Ana cree que la delincuencia se ha disparado, aunque las estadísticas no lo muestran.",
    detect: ["La impresión se basa en casos recientes o llamativos.", "No se ha consultado una serie de datos."],
    respond: "Compara con datos oficiales de varios años, no con lo que más se recuerda.",
    refs: ["tk1973", "tk1974"],
    tool: { href: "/datos", label: "Consultar series oficiales" },
  },
  {
    id: "anclaje",
    kind: "sesgo",
    name: "Anclaje",
    summary: "La primera cifra que vemos condiciona nuestras estimaciones posteriores, aunque no tenga relación.",
    example: "Una tienda marca «antes 200 €, ahora 120 €» y Luis siente que es una ganga sin comprobar el precio habitual.",
    detect: ["Hay una cifra de referencia que nadie justifica.", "La comparación se hace solo con esa cifra."],
    respond: "Busca una referencia independiente antes de juzgar si una cifra es alta o baja.",
    refs: ["tk1974"],
  },
  {
    id: "encuadre",
    kind: "sesgo",
    name: "Efecto de encuadre",
    summary: "La misma información provoca decisiones distintas según cómo se presente.",
    example: "Un tratamiento con «90 % de supervivencia» parece mejor que uno con «10 % de mortalidad», aunque es lo mismo.",
    detect: ["Reformula el dato al revés: ¿cambia tu impresión?", "¿Se dan cifras absolutas además de porcentajes?"],
    respond: "Expresa el dato de las dos formas y, si puedes, en números absolutos.",
    refs: ["tk1981"],
    tool: { href: "/auditoria-estadistica", label: "Porcentajes frente a puntos" },
  },
  {
    id: "tasa-base",
    kind: "sesgo",
    name: "Olvido de la tasa base",
    summary: "Nos fijamos en un dato llamativo y olvidamos lo frecuente que es algo en general.",
    example: "«El 60 % de los accidentes los tienen conductores que no bebieron»: suena a que beber es seguro, pero la mayoría de los conductores no beben.",
    detect: ["¿Respecto a cuántos? ¿Qué proporción hay en el total?", "Falta el dato de comparación."],
    respond: "Pregunta siempre por el total y por la proporción en cada grupo.",
    refs: ["kt1973", "kahneman2011"],
    tool: { href: "/auditoria-estadistica", label: "Comparar por habitante" },
  },
  {
    id: "verdad-ilusoria",
    kind: "sesgo",
    name: "Efecto de verdad ilusoria",
    summary: "Una afirmación repetida muchas veces nos parece más verdadera, aunque sea falsa.",
    example: "Un bulo que has leído en cinco grupos distintos te parece cierto aunque nadie haya aportado una fuente.",
    detect: ["¿Lo crees porque lo has comprobado o porque te suena?", "¿Todas las versiones remiten a la misma fuente, o a ninguna?"],
    respond: "La repetición no es una prueba. Busca el origen de la afirmación.",
    refs: ["hasher1977"],
  },
  {
    id: "arrastre",
    kind: "sesgo",
    name: "Conformidad con el grupo",
    aka: ["Efecto arrastre"],
    summary: "Tendemos a ajustar nuestra opinión a la del grupo, incluso cuando lo que vemos nos indica otra cosa.",
    example: "En un grupo de mensajería todos dan por buena una noticia y Pedro, que tenía dudas, se calla y la comparte.",
    detect: ["¿Opinaría lo mismo si estuviera solo?", "¿Alguien del grupo ha comprobado la información?"],
    respond: "Pregunta por la fuente aunque seas el único que duda: suele haber más personas pensando lo mismo.",
    refs: ["asch1956"],
  },
  {
    id: "dunning-kruger",
    kind: "sesgo",
    name: "Efecto Dunning-Kruger",
    summary: "Quien sabe poco de un tema tiende a sobreestimar lo que sabe.",
    example: "Tras leer dos artículos, Javier está seguro de entender un tema mejor que quienes llevan años estudiándolo.",
    detect: ["¿Cuánto tiempo he dedicado realmente a este tema?", "¿Sé qué es lo que no sé?"],
    respond: "Contrasta tu opinión con especialistas y con las dudas que ellos mismos reconocen.",
    nuance: "Hay debate científico sobre su magnitud: parte del efecto podría deberse a cómo se analizan los datos. Úsalo como invitación a la humildad, no como insulto.",
    refs: ["kruger1999"],
  },
  {
    id: "punto-ciego",
    kind: "sesgo",
    name: "Punto ciego del sesgo",
    summary: "Vemos con facilidad los sesgos de los demás, pero nos cuesta reconocer los nuestros.",
    example: "Lucía detecta enseguida la parcialidad de los medios que no lee, pero no la de los que lee cada día.",
    detect: ["¿Aplico a mis fuentes la misma crítica que a las de los demás?"],
    respond: "Revisa tus fuentes habituales con el mismo método que usarías con las que no te gustan.",
    refs: ["pronin2002"],
  },

  // ------------------------------------------------------------------------------------------
  // Técnicas de manipulación
  // ------------------------------------------------------------------------------------------
  {
    id: "contexto-falso",
    kind: "manipulacion",
    name: "Contexto falso",
    summary: "Contenido real (una foto, un vídeo, una cita) presentado con una fecha, un lugar o un significado que no le corresponde.",
    example: "Una foto real de una inundación de hace años circula como si fuera de ayer en otra ciudad.",
    detect: ["Busca la imagen en un buscador de imágenes para ver dónde apareció antes.", "Fíjate en carteles, matrículas, clima o ropa que no encajen."],
    respond: "Rastrea el origen: la primera publicación suele aclarar fecha y lugar.",
    refs: ["wardle2017"],
    tool: { href: "/verificar", label: "Verificar una imagen" },
  },
  {
    id: "contenido-manipulado",
    kind: "manipulacion",
    name: "Contenido manipulado",
    aka: ["Cita recortada"],
    summary: "Contenido real alterado: una imagen retocada, un audio editado o una frase recortada que cambia su sentido.",
    example: "Se difunde «no hay que pagar impuestos» de una entrevista en la que la frase completa era «no hay que pagar impuestos dos veces por lo mismo».",
    detect: ["La cita es muy corta o empieza a mitad de frase.", "No se enlaza la fuente completa."],
    respond: "Busca la intervención o el documento completo y lee lo que hay antes y después.",
    refs: ["wardle2017"],
  },
  {
    id: "suplantacion",
    kind: "manipulacion",
    name: "Suplantación",
    summary: "Se imita a un medio, a una institución o a una persona conocida para dar credibilidad a un contenido falso.",
    example: "Una captura con el logotipo de un ministerio anuncia una ayuda que no aparece en su web ni en el BOE.",
    detect: ["Comprueba la dirección web exacta y la cuenta oficial.", "Busca la noticia en la web del supuesto autor."],
    respond: "Acude directamente a la fuente oficial; no a la captura.",
    refs: ["wardle2017", "roozenbeek2019"],
    tool: { href: "/legislacion", label: "Buscar en el BOE" },
  },
  {
    id: "titular-enganoso",
    kind: "manipulacion",
    name: "Titular engañoso",
    aka: ["Conexión falsa"],
    summary: "El titular, la imagen o el resumen no se corresponden con lo que dice el contenido.",
    example: "Titular: «Prohíben el café». Texto: una cafetería concreta retira una marca de su carta.",
    detect: ["Lee la noticia completa antes de compartirla.", "Compara el titular con el primer párrafo y con los datos."],
    respond: "Comparte, si acaso, con una frase que describa lo que la noticia dice de verdad.",
    refs: ["wardle2017"],
  },
  {
    id: "seleccion-datos",
    kind: "manipulacion",
    name: "Selección interesada de datos",
    aka: ["Cherry picking"],
    summary: "Se eligen solo los datos, años o casos que apoyan una idea y se ocultan los demás.",
    example: "«El paro ha subido un 20 %», comparando el mes más bajo del año pasado con el más alto de este.",
    detect: ["¿Por qué ese periodo de inicio y de fin?", "¿Qué dice la serie completa?"],
    respond: "Pide la serie completa y compara periodos equivalentes (el mismo mes o trimestre de cada año).",
    refs: ["cook2017", "huff1954"],
    tool: { href: "/auditoria-estadistica", label: "Probar otros años de inicio" },
  },
  {
    id: "grafico-enganoso",
    kind: "manipulacion",
    name: "Gráfico engañoso",
    summary: "Un gráfico con el eje recortado, escalas distintas o periodos elegidos exagera o esconde un cambio.",
    example: "Un gráfico del paro con el eje vertical empezando en 9,5 % hace que una bajada de 0,3 puntos parezca enorme.",
    detect: ["Mira dónde empieza el eje vertical.", "Compara el tamaño visual del cambio con el cambio real."],
    respond: "Calcula el cambio real en números y, si puedes, mira el gráfico con el eje desde cero.",
    refs: ["tufte1983", "huff1954"],
    tool: { href: "/auditoria-estadistica", label: "Medir la distorsión de un gráfico" },
  },
  {
    id: "falsos-expertos",
    kind: "manipulacion",
    name: "Falsos expertos",
    summary: "Se presenta como autoridad a alguien sin formación en el tema, o a una minoría como si representara a la comunidad científica.",
    example: "Un vídeo presenta a «un científico» que habla de vacunas, pero su especialidad es la ingeniería y no ha publicado sobre el tema.",
    detect: ["¿Cuál es su especialidad y qué ha publicado sobre esto?", "¿Qué dicen las sociedades científicas del área?"],
    respond: "Comprueba la trayectoria del experto y el consenso de su campo.",
    refs: ["diethelm2009", "cook2017"],
  },
  {
    id: "expectativas-imposibles",
    kind: "manipulacion",
    name: "Expectativas imposibles",
    summary: "Se exige una certeza absoluta que ninguna ciencia puede dar, y se usa la incertidumbre normal para rechazar todo lo demás.",
    example: "«Mientras no se pueda predecir con exactitud el tiempo de dentro de un mes, no hay que creerse ningún informe sobre el clima».",
    detect: ["Se pide «prueba al 100 %».", "Se confunde incertidumbre con ignorancia total."],
    respond: "Pregunta qué grado de confianza dan los estudios y qué margen de error tienen.",
    refs: ["diethelm2009", "cook2017"],
  },
  {
    id: "conspiracion",
    kind: "manipulacion",
    name: "Teoría de la conspiración",
    summary: "Se explica un hecho como un plan secreto de un grupo poderoso, y la falta de pruebas se presenta como prueba de que lo ocultan.",
    example: "«Los expertos lo esconden, pero tú no eres tonto: compártelo antes de que lo borren».",
    detect: ["Cualquier prueba en contra se interpreta como parte del plan.", "Llamadas a compartir rápido «antes de que lo borren»."],
    respond: "Pregunta qué prueba podría demostrar que la teoría es falsa. Si ninguna valdría, no es una explicación comprobable.",
    nuance: "Las conspiraciones reales existen y se han demostrado con documentos y sentencias: la diferencia está en las pruebas.",
    refs: ["diethelm2009", "roozenbeek2019"],
  },
  {
    id: "polarizacion",
    kind: "manipulacion",
    name: "Polarización",
    aka: ["Nosotros contra ellos"],
    summary: "Se presenta un asunto como una lucha entre dos bandos para provocar indignación y que se comparta sin pensar.",
    example: "«Mira lo que dicen los de siempre: esto va de ellos contra nosotros».",
    detect: ["El mensaje busca indignar más que informar.", "Se habla de grupos enteros como si todos pensaran igual."],
    respond: "Pregunta qué dice exactamente el dato y quién lo dice; deja la indignación para después de comprobarlo.",
    refs: ["roozenbeek2019"],
  },
  {
    id: "desacreditar",
    kind: "manipulacion",
    name: "Desacreditar a quien verifica",
    summary: "Ante una desmentida, se ataca a quien la hace (medio, verificador, científico) en lugar de rebatir las pruebas.",
    example: "«Ese desmentido no vale: los verificadores están comprados».",
    detect: ["No se discute ninguna de las pruebas presentadas.", "Se acusa sin aportar datos."],
    respond: "Pide que se señale qué prueba concreta es incorrecta y por qué.",
    refs: ["roozenbeek2019"],
  },
];

/** Método de lectura lateral (SIFT), adaptado al español. */
export const FOUR_STEPS: { title: string; text: string }[] = [
  { title: "Para", text: "Antes de reaccionar o compartir, detente. Si algo te indigna o te alegra mucho, es el momento de más cuidado." },
  { title: "Investiga la fuente", text: "Sal de la página y busca quién la publica: ¿quién es, qué intereses tiene, qué dicen otros de ella?" },
  { title: "Busca otras fuentes", text: "Comprueba si fuentes independientes cuentan lo mismo. Si nadie más lo recoge, desconfía." },
  { title: "Rastrea el origen", text: "Sigue las citas, imágenes y datos hasta su fuente original y comprueba que dicen lo mismo." },
];
export const FOUR_STEPS_REFS: ReferenceId[] = ["wineburg2023", "wineburg2019"];

export interface Exercise {
  id: string;
  /** Situación inventada. */
  text: string;
  options: string[];
  answer: string;
  explanation: string;
}

/** Ejercicios con situaciones INVENTADAS. Las opciones son ids de CONCEPTS. */
export const EXERCISES: Exercise[] = [
  {
    id: "e1",
    text: "«No hagas caso de lo que dice la doctora sobre la vacuna: la semana pasada la multaron por aparcar mal».",
    options: ["hombre-de-paja", "ad-hominem", "autoridad"],
    answer: "ad-hominem",
    explanation: "La multa no tiene relación con lo que dice sobre la vacuna: se ataca a la persona, no a sus argumentos.",
  },
  {
    id: "e2",
    text: "—Creo que deberíamos revisar el presupuesto de las fiestas. —Ya, tú lo que quieres es acabar con las tradiciones del pueblo.",
    options: ["falso-dilema", "pista-falsa", "hombre-de-paja"],
    answer: "hombre-de-paja",
    explanation: "Revisar un presupuesto no es «acabar con las tradiciones»: se ataca una versión exagerada de lo que se dijo.",
  },
  {
    id: "e3",
    text: "«O aprobamos hoy esta reforma tal como está, o el sistema quebrará el mes que viene».",
    options: ["falso-dilema", "mayoria", "peticion-de-principio"],
    answer: "falso-dilema",
    explanation: "Se plantean solo dos opciones extremas. Podría haber otras: modificar la reforma, aprobarla más tarde, aplicar otras medidas…",
  },
  {
    id: "e4",
    text: "«Desde que el ayuntamiento cambió de empresa de limpieza han bajado las quejas: la nueva empresa es mucho mejor».",
    options: ["generalizacion", "post-hoc", "y-tu-mas"],
    answer: "post-hoc",
    explanation: "Puede ser cierto, pero que algo ocurra después no prueba que sea la causa. ¿Cambió también el sistema de quejas, el clima o el número de vecinos?",
  },
  {
    id: "e5",
    text: "—La concejalía de deportes ha gastado el doble de lo previsto. —¿Y qué me dices de lo que gastasteis vosotros hace ocho años?",
    options: ["y-tu-mas", "ad-hominem", "miedo"],
    answer: "y-tu-mas",
    explanation: "La respuesta no explica el gasto actual: desvía la crítica hacia lo que hizo otro. Las dos cosas pueden analizarse, pero por separado.",
  },
  {
    id: "e6",
    text: "«Un estudio dice que este producto engorda, pero mi prima lo toma todos los días y está delgadísima».",
    options: ["autoridad", "generalizacion", "punto-medio"],
    answer: "generalizacion",
    explanation: "Un único caso no permite contradecir un estudio con muchas personas.",
  },
  {
    id: "e7",
    text: "Después de ver en las noticias tres incendios en una semana, Rosa cree que este año hay muchos más incendios que nunca, sin haber mirado los datos.",
    options: ["disponibilidad", "anclaje", "dunning-kruger"],
    answer: "disponibilidad",
    explanation: "Los casos recientes y llamativos se recuerdan mejor y hacen que algo parezca más frecuente de lo que es. Hay que mirar la serie de varios años.",
  },
  {
    id: "e8",
    text: "Una inmobiliaria enseña primero un piso muy caro y después otro algo más barato. A Tomás el segundo le parece económico, aunque está por encima del precio medio de la zona.",
    options: ["encuadre", "anclaje", "confirmacion"],
    answer: "anclaje",
    explanation: "El primer precio sirve de referencia (ancla) y condiciona cómo se juzga el segundo.",
  },
  {
    id: "e9",
    text: "Un anuncio dice «el 95 % de los clientes no ha tenido problemas». Otro, del mismo producto, dice «1 de cada 20 clientes ha tenido problemas». El primero parece mucho mejor.",
    options: ["encuadre", "tasa-base", "verdad-ilusoria"],
    answer: "encuadre",
    explanation: "Es el mismo dato presentado de dos formas: cambia la impresión, no la realidad.",
  },
  {
    id: "e10",
    text: "Circula una foto real de colas en un supermercado con el texto «Así están hoy los supermercados». La foto es de hace varios años y de otro país.",
    options: ["contenido-manipulado", "contexto-falso", "suplantacion"],
    answer: "contexto-falso",
    explanation: "La foto no está retocada: es real, pero se presenta con una fecha y un lugar que no le corresponden.",
  },
  {
    id: "e11",
    text: "Un gráfico muestra el precio del pan con el eje vertical empezando en 1,20 €. Una subida de 5 céntimos parece que lo ha duplicado.",
    options: ["seleccion-datos", "grafico-enganoso", "titular-enganoso"],
    answer: "grafico-enganoso",
    explanation: "Al recortar el eje, la diferencia visual es mucho mayor que la real (unos 4 %).",
  },
  {
    id: "e12",
    text: "«Unos dicen que la Tierra es redonda y otros que es plana. Lo justo es dar el mismo tiempo a cada postura».",
    options: ["punto-medio", "mayoria", "peticion-de-principio"],
    answer: "punto-medio",
    explanation: "Las dos posturas no tienen pruebas comparables. Darles el mismo peso crea una falsa impresión de debate.",
  },
  {
    id: "e13",
    text: "«Los medios no te lo van a contar. Si no aparece en ningún sitio es porque lo están tapando. Compártelo antes de que lo borren».",
    options: ["conspiracion", "polarizacion", "falsos-expertos"],
    answer: "conspiracion",
    explanation: "La falta de pruebas se presenta como prueba de que se oculta algo, y se pide compartir con prisa.",
  },
];

export function conceptById(id: string): Concept | undefined {
  return CONCEPTS.find((c) => c.id === id);
}

export function formatReference(r: Reference): string {
  return `${r.authors} (${r.year}). ${r.title}. ${r.where}.`;
}

/** Búsqueda sin tildes ni mayúsculas en nombre, otros nombres y resumen. */
export function searchConcepts(query: string, concepts: Concept[] = CONCEPTS): Concept[] {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return concepts;
  return concepts.filter((c) => norm([c.name, ...(c.aka ?? []), c.summary].join(" ")).includes(q));
}

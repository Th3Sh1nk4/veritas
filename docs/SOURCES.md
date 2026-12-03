# Registro de fuentes

Regla: **no se asume que existe una API sin comprobarla**, y cada integración se basa en la
documentación oficial. Las fuentes no reciben puntuaciones de veracidad: se evalúa su utilidad para
cada afirmación concreta.

Código: [`packages/source-connectors`](../packages/source-connectors). Respuestas reales capturadas
para las pruebas: [`test/fixtures`](../packages/source-connectors/test/fixtures/README.md).

## Fuentes activas (revisadas el 2026-12-01)

| Fuente | Qué ofrece el conector | Licencia y atribución | Particularidades observadas |
|---|---|---|---|
| **BOE** | Sumario diario; búsqueda en legislación consolidada (título, texto, vigencia, fechas); metadatos y situación de una norma (vigente, derogada, anulada); índice, texto por bloques con versiones históricas y análisis (relaciones con otras normas), en XML | Condiciones de la Agencia Estatal BOE. «Fuente de los datos: Agencia Estatal Boletín Oficial del Estado» + enlace a boe.es. Los textos consolidados son informativos, no oficiales | Los días sin BOE devuelven 404 **en XML** aunque se pida JSON. El listado no incluye los indicadores de derogación: la situación solo es fiable con `/metadatos` |
| **INE** (Tempus3) | Datos de una serie (últimos n periodos o intervalo de fechas) y sus metadatos legibles | CC BY 4.0. «Fuente: Sitio web del INE: www.ine.es» (o «Elaboración propia con datos…» si se transforman) | Fechas en milisegundos de la medianoche de Madrid. Una serie inexistente devuelve **500 con HTML** |
| **Eurostat** | Cualquier conjunto de datos con filtros por dimensión y periodo, decodificado de JSON-stat 2.0 | Reutilización libre citando el conjunto de datos y la fecha de acceso | Las consultas grandes pueden responder 413 asíncrono («vuelve más tarde») |
| **datos.gob.es** | Búsqueda en el catálogo por título, con la licencia propia de cada conjunto de datos | Condiciones generales (Ley 37/2007); cada conjunto de datos tiene su propia licencia **o no la indica** | Formatos heterogéneos según el organismo: tamaños como número o texto, formatos como URI u objeto, enlaces como texto o lista. Un conjunto de datos ilegible se omite y se cuenta, sin romper la página |

Las atribuciones exactas y las condiciones están en
[`src/attribution.ts`](../packages/source-connectors/src/attribution.ts): **todo dato mostrado en
VERITAS debe ir acompañado de su atribución y de su fecha de actualización.**

## Indicadores del explorador de datos

| Indicador | Fuente y código | Cobertura comprobada (2026-12-02) |
|---|---|---|
| Tasa de paro | INE `EPA423474` (tabla 65219), base 2021 | T1 2002 – T3 2026, trimestral |
| Inflación anual | INE `IPC290750` (tabla 76134), base 2025 | ene 1962 – nov 2026 (avance), mensual. Los datos de 1962-1969 llegan sin «Fecha»: se reconstruye con año y periodo |
| Índice IPC general | INE `IPC290751` (tabla 24077), base 2025 | ene 2002 – oct 2026, mensual (herramienta de poder adquisitivo) |
| Asalariados fijos discontinuos | INE `EPA416748` (tabla 65197), base 2021 | T1 2002 – T3 2026, trimestral, miles |
| Coste salarial por trabajador | INE `ETCL1527` (tabla 6038) | T1 2008 – T2 2026, trimestral, euros |
| Precio de la vivienda | INE `IPV1209` (tabla 80270), base 2025 | T1 2007 – T2 2026, trimestral |
| Deuda pública | Eurostat `gov_10q_ggdebt` (ES, PC_GDP, S13, GD) | hasta 2026-Q2 |
| Población | Eurostat `demo_pjan` (ES, TOTAL, T) | hasta 2025 |

Las cuatro fuentes permiten consultas directas desde el navegador (`Access-Control-Allow-Origin: *`),
así que el explorador lee los datos al momento, sin copiarlos.


### Cuentas y gasto público (Eurostat, comprobado el 2026-12-04)

| Indicador | Conjunto y filtros | Cobertura |
|---|---|---|
| Ingresos públicos | `gov_10a_main` · `unit=PC_GDP`, `sector=S13`, `na_item=TR` | 1995–2025 |
| Gasto público total | `gov_10a_main` · `na_item=TE` | 1995–2025 |
| Déficit o superávit | `gov_10a_main` · `na_item=B9` | 1995–2025 |
| Gasto en vejez | `gov_10a_exp` · `na_item=TE`, `cofog99=GF1002` | 1995–2024 (2024 provisional) |
| Gasto en sanidad | `gov_10a_exp` · `cofog99=GF07` | 1995–2024 (2024 provisional) |
| Gasto en educación | `gov_10a_exp` · `cofog99=GF09` | 1995–2024 (2024 provisional) |
| Gasto en orden público y seguridad | `gov_10a_exp` · `cofog99=GF03` | 1995–2024 (2024 provisional) |

Todos con `geo=ES`; la media europea se pide con los mismos filtros y `geo=EU27_2020` (en COFOG
empieza en 2010). El gasto por funciones llega con un año más de retraso que los totales: la
prueba en directo exige 2024 o posterior para `gov_10a_exp` y 2025 para el resto, y comprueba que
el dato europeo es del mismo año que el español.

## Cómo se ha comprobado

- Documentación oficial leída: página de la API del BOE y sus guías en PDF; referencia de la API
  JSON del INE; guías de la Statistics API de Eurostat; lista de endpoints de datos.gob.es.
- Respuestas reales capturadas y usadas en 26 pruebas automáticas, incluidas caídas, tiempos de
  espera, errores temporales con reintento y cambios de formato.
- Pruebas en vivo: `pnpm --filter @veritas/source-connectors test:live`.
- Barrido de robustez: 816 conjuntos de datos.gob.es (20 páginas, 10 búsquedas) y 18 sumarios del
  BOE (4646 disposiciones). El barrido encontró tres variaciones de formato en datos.gob.es que se
  han incorporado como pruebas.

## Fuentes bibliográficas (Biblioteca, revisadas el 2026-12-03)

| Fuente | Uso en VERITAS | Condiciones | Particularidades observadas |
|---|---|---|---|
| **Open Library** (Internet Archive) | Comprobar que cada obra de la Biblioteca existe en un catálogo abierto (prueba en directo `packages/ui/src/library.verify.test.ts`) y enlace de búsqueda para personas | El Internet Archive no reclama derechos sobre los datos. Sus API **no deben usarse como motor de datos de otros servicios**: caché, sin peticiones masivas, 1 petición/s sin identificarse | Una obra aparece repartida en varias fichas; el «primer año de publicación» falla a menudo en clásicos (1644 para el *Discurso del método*, 1907 para Hume, 1955 para Kuhn). **No se usa como fuente del año** |
| **Wikidata** | Fuente del año de primera publicación (propiedad P577), comprobado en la misma prueba | CC0 | Coincide en los 29 libros con identificador. Sin fecha: Feijoo y Arenal (comprobados con Wikipedia y Open Library) |
| **Catálogo de la Biblioteca Nacional de España** | Solo enlace de búsqueda de ejemplares | — | `datos.bne.es` devuelve 403 a las peticiones automáticas: no se usa ni se fuerza |

VERITAS **no consulta** estos servicios cada vez que alguien abre la Biblioteca: la lista es fija,
se comprueba con la prueba en directo y la pantalla solo enlaza. No se muestran portadas (son
obra de cada editorial).

## Fuentes de Historia (revisadas el 2026-12-03)

| Fuente | Uso en VERITAS | Condiciones | Particularidades observadas |
|---|---|---|---|
| **Wikidata** | Fecha de cada hito (P571, P577 o P585) cuando tiene precisión de día | CC0 | Para 1812, 1837, 1845 y 1869 solo da el año: la fecha se toma del pie de firma del texto. El elemento del Convenio Europeo es Q183191 |
| **Wikisource en español** | Enlace al texto de las constituciones históricas y comprobación de la fecha en el pie de firma (`action=raw`) | Textos en dominio público; transcripción hecha por voluntarios (se indica en pantalla) | La de 1837 tiene tres fechas (Cortes 8 de junio, aceptación 17, promulgación 18): se usa la de promulgación |
| **BOE** (`/buscar/doc.php`) | Texto y fecha de publicación de la Ley para la Reforma Política (BOE-A-1977-165), la ratificación del Convenio Europeo (BOE-A-1979-24010) y la Constitución (BOE-A-1978-31229) | Reutilización libre citando la fuente | La API de sumarios no cubre la Gaceta histórica (404 para 1812 y 1931); la Ley 1/1977 y el Convenio no están en legislación consolidada |
| **ONU, Tribunal Europeo de Derechos Humanos, EUR-Lex, Consejo Constitucional de Francia** | Solo enlaces a los textos oficiales | — | EUR-Lex sirve la versión de 2016 de la Carta, que recoge la proclamación del 7 de diciembre de 2000 |

La línea del tiempo es fija: la pantalla no consulta estos servicios. La prueba en directo
comprueba fechas, frases y enlaces.

## Fuentes de la Reflexión del día (revisadas el 2026-12-04)

| Fuente | Citas | Particularidades observadas |
|---|---|---|
| **Centro Virtual Cervantes** (edición del Quijote del Instituto Cervantes) | Quijote II, 10 y II, 58 | El texto lleva llamadas de nota pegadas a las palabras («quiebra2»): el fragmento comprobado evita esos puntos. Project Gutenberg estaba en mantenimiento ese día |
| **Wikisource en español** | Gracián (aforismos 105 y 181), Feijoo («Voz del pueblo»), Machado (Nuevas canciones, LXXXV), Constitución de 1812 (art. 371) | Textos en dominio público |
| **Naciones Unidas** | Declaración Universal, artículos 1 y 19 | Texto oficial en español |
| **BOE** (texto consolidado) | Constitución de 1978, artículos 1.1, 14 y 20.1 d) | Los textos legales no tienen derechos de autor (art. 13 de la Ley de Propiedad Intelectual) |

Descartadas: frases célebres que no aparecen en la obra del autor (por ejemplo, «Odia el delito y
compadece al delincuente» no figura en los textos de Concepción Arenal de Wikisource), un verso
de Machado cuyo año de primera edición no se ha podido confirmar y la traducción de la
Declaración de 1789 de Wikisource (traducción sin autor identificado).

## Cómo llegan los datos a la pantalla

El 2026-12-03 el INE dejó de enviar la cabecera CORS: un navegador ya no puede consultar su API
directamente. Para no depender de esa decisión de cada organismo:

- **Web:** las peticiones pasan por un intermediario propio, `/api/fuentes/<fuente>/…`
  ([`route.ts`](../apps/web/src/app/api/fuentes/%5Bsource%5D/%5B...path%5D/route.ts)). Solo admite
  una **lista cerrada** de rutas por fuente
  ([`proxy-rules.ts`](../packages/source-connectors/src/proxy-rules.ts)); cualquier otra devuelve 400.
  Las respuestas se guardan en caché (15 min el BOE, 1 h el resto) y tienen un tamaño máximo.
- **App instalada (Tauri):** las peticiones salen de la parte nativa con el complemento HTTP de
  Tauri, limitado a las mismas cuatro direcciones en `src-tauri/capabilities/default.json`.
- **Pruebas:** los conectores siguen pudiendo consultar directamente desde Node.

Las pantallas no eligen la vía: la reciben de `SourcesProvider` (`packages/ui/src/lib/sources.tsx`).

## Medios de comunicación

Actualidad enlaza **solo a la portada** de 26 medios
([`media.ts`](../packages/source-connectors/src/media.ts)) y no reproduce titulares ni textos: la
revisión de sus condiciones (2026-12-02) mostró que la mayoría reservan esos derechos. La solicitud
de autorización y lo observado en cada medio están en [PERMISO-MEDIOS.md](PERMISO-MEDIOS.md).

## Normas citadas en análisis

| Norma | Identificador | Uso |
|---|---|---|
| Orden de 11 de marzo de 1985, criterios estadísticos para la medición del paro registrado | BOE-A-1985-4112 (localizada con el sumario del BOE del 14-03-1985; no está en la colección consolidada) | Caso de estudio de fijos discontinuos: la orden no menciona a este colectivo |
| Real Decreto-ley 32/2021 (reforma laboral) | BOE-A-2021-21788 | Reescribe el artículo 16 del Estatuto de los Trabajadores (contrato fijo-discontinuo) |

## Pendientes

| Fuente | Estado |
|---|---|
| Ministerio de Trabajo / SEPE: demandantes de empleo con relación laboral (fijos discontinuos inactivos) | No localizado en las tablas del SEPE; las páginas de estadísticas del Ministerio fallan a las peticiones automáticas (error de certificado). Necesario para cerrar el caso de estudio |
| Congreso de los Diputados | 403 a peticiones automatizadas. Hay que estudiar sus ficheros de datos abiertos; no se fuerza el acceso |
| Senado, Tribunal Constitucional, Tribunal de Cuentas, CGPJ, Fiscalía, ministerios, boletines autonómicos, EUR-Lex, Parlamento Europeo, ONU | Por incorporar (cada una con su revisión de documentación y condiciones) |
| Titulares de medios (RSS) | Solo con autorización escrita de cada medio ([PERMISO-MEDIOS.md](PERMISO-MEDIOS.md)) |

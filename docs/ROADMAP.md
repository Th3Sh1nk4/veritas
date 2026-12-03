# Roadmap

Regla: no se avanza a la siguiente fase con errores importantes en la anterior. Cada fase termina
con pruebas automáticas en verde.

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Auditoría del entorno, arquitectura y plan | ✅ Completada |
| 1 | Monorepositorio, sistema de diseño, componentes, navegación, responsive, esquema de base de datos, variables de entorno, documentación | ✅ Completada (ver «Límites» abajo) |
| 2 | Inicio, buscador, entrada de contenido (texto, enlace, archivos), autenticación y sincronización de preferencias | ✅ Completada |
| 3 | Motor de verificación (12 etapas), workers, evidencias, citas, informes, historial | 🟡 Construido y probado; falta la prueba real con la clave de IA |
| 4 | Auditoría estadística, OCR, transcripción, vídeo con marcas de tiempo | 🟡 Auditoría estadística y lectura de texto en imágenes (OCR) disponibles; audio, vídeo y PDF pendientes |
| 5 | Conectores BOE, INE, Eurostat y datos.gob.es con datos reales | ✅ Completada (Congreso pendiente: bloquea peticiones automáticas) |
| 6 | Actualidad y explorador legislativo | 🟡 Explorador legislativo y actualidad institucional disponibles; comparación de medios a la espera de autorizaciones |
| 7 | Historia, pensamiento crítico y biblioteca | ✅ Pensamiento crítico, biblioteca, historia y reflexión del día disponibles |
| 8 | Explorador de datos y donaciones | 🟡 Explorador disponible (13 indicadores, con cuentas y gasto público); donaciones pendientes |
| 9 | Compilación y pruebas en Windows, macOS, Android, iOS, iPadOS y web | Pendiente |
| 10 | Seguridad, accesibilidad, rendimiento, revisión legal, distribución | Pendiente |

## Fase 1: qué se ha comprobado

- Web (Next.js): compila y se ha revisado en el navegador en escritorio y móvil, con tema claro y oscuro.
- App de escritorio Windows (Tauri): compilada (`veritas.exe`) y abierta; muestra la interfaz.
- Base de datos: migración aplicada sobre PostgreSQL (PGlite) con pruebas de RLS y restricciones.
- Pruebas unitarias, de componentes (incluye axe), de contraste WCAG y de extremo a extremo (Playwright).

## Fase 1: límites conocidos

- Supabase **no** se ha conectado a un proyecto real: falta Docker (local) o una cuenta (nube).
  La migración está probada en PGlite, no en una instancia de Supabase.
- Android, iOS y macOS no se han compilado (falta Android Studio y un Mac).
- No hay instalador firmado de Windows (`tauri build` sin firma; la firma requiere certificado).

## Fase 2: estado

Hecho y probado (unitarias, componentes y Playwright):
- Verificador con dos modos: texto/enlace y archivo. Los archivos se validan por su firma real
  (no por la extensión) y por tamaño; no se suben a ningún sitio todavía.
- Cliente de Supabase que rechaza claves secretas y funciona sin configuración (modo sin cuentas).
- «Mi cuenta»: registro con confirmación por correo, acceso, recuperación de contraseña y cierre de sesión.
- Sincronización de preferencias con la cuenta (`user_data.user_preferences`).
- Migración: perfil vacío al registrarse.

Comprobado contra el proyecto real de Supabase (2026-12-01, región UE):
- Migraciones y semilla aplicadas; esquemas expuestos; contraseña mínima de 10 caracteres.
- Desde fuera con la clave pública: fuentes legibles; investigaciones y preferencias ajenas invisibles;
  `ops` inaccesible; escrituras sin permiso rechazadas.
- Registro real, confirmación por correo, acceso, creación automática del perfil y sincronización
  de preferencias (verificado en la base de datos).

Pendiente:
- Prueba de RLS entre dos cuentas reales (de momento cubierta por las pruebas en PGlite).
- Enlaces de los correos dentro de las apps nativas (enlaces profundos, Fase 9).
- Borrado de la cuenta desde la app (necesita la API con `service_role`, Fase 3).

## Fase 3: estado

Hecho y probado:
- Motor (`packages/research-engine`): extracción, investigación con búsqueda web, validación literal
  de citas descargando cada fuente (con protección SSRF), conclusión y reglas deterministas de
  suficiencia que la IA no puede saltarse.
- Trabajador (`apps/worker`) con cola en Postgres, reintentos y registro del coste de cada investigación.
- Guardado atómico de cada informe como versión nueva (`research.save_investigation_report`).
- Límite de 10 verificaciones por persona y día. Cuenta obligatoria para verificar.
- Pantallas: envío, progreso por etapas, informe con tres niveles de lectura, evidencias con estado
  de validación, historial de versiones y «Tus verificaciones».

Pendiente:
- Prueba real con `ANTHROPIC_API_KEY` y medición del coste por verificación.
- Despliegue del trabajador en un servidor (ahora se ejecuta en local).
- Las fuentes en PDF aún no se validan automáticamente (Fase 4).

## Fase 4: estado

Hecho (sin IA, sin coste):
- `packages/stats-audit`: nominal frente a real con medias anuales del IPC, años incompletos,
  sensibilidad a la fecha de inicio, eje truncado (factor de mentira de Tufte), porcentaje frente a
  puntos porcentuales y total frente a por habitante.
- Pantalla `/auditoria-estadistica` con tres herramientas que leen el IPC real del INE (`IPC290751`).

- Caso de estudio «¿baja el paro por los fijos discontinuos?» con cifras en directo del INE, normas
  del BOE, lo no verificado y una valoración provisional (fecha del análisis en el código:
  `CASE_FD_ANALYSIS_DATE`).

- Lectura de texto en imágenes (OCR) en «Verificar archivo», **dentro del dispositivo** (Tesseract
  con tesseract.js y el modelo de español `best_int`): la imagen no se sube. El motor y el modelo
  se sirven desde el propio VERITAS (`scripts/copy-ocr-assets.mjs`, carpeta `/ocr`). El texto es
  editable, se avisa si la confianza es baja (< 60 %) y se recuerda que una captura no prueba que
  alguien publicara el texto. PNG, JPEG, WebP y GIF; HEIC no (solo lo descodifica Safari).
  Comprobado con una captura generada en la prueba de extremo a extremo y con la CSP de la app.

Pendiente: obtener la cifra oficial de fijos discontinuos inactivos inscritos (Ministerio de Trabajo)
y confirmar con el INE cómo clasifica la EPA a este colectivo fuera de temporada; texto de PDF,
transcripción, análisis de vídeo y lectura de gráficos en imágenes (requieren
procesamiento en servidor y, en parte, IA); medias que ocultan diferencias (necesita datos de
distribución); cambios de metodología entre series.

## Fase 6: estado

Hecho:
- `/legislacion`: búsqueda en la legislación consolidada del BOE (título, texto, solo vigentes),
  ficha de cada norma con su situación según el BOE (vigente, derogada, anulada, vigencia agotada;
  «sin confirmar» cuando el listado no lo indica), fechas, enlaces oficiales y ELI.
- Texto artículo por artículo con la redacción vigente y las redacciones anteriores con sus fechas.
- Normas posteriores que la modifican y anteriores a las que afecta.
- Acceso directo a la Constitución. Aviso de carácter informativo en todas las pantallas.

- `/actualidad`: BOE del día (o el último publicado, con navegación entre días), últimos datos
  oficiales del INE y Eurostat, y directorio de 26 medios que enlaza solo a su portada.
- Las fuentes oficiales se consultan a través de un intermediario propio (web) o del HTTP nativo
  (app), porque el INE dejó de admitir consultas desde el navegador el 2026-12-03.

Pendiente: votaciones y tramitación (el Congreso bloquea las consultas automáticas), explicaciones
en lenguaje sencillo (requieren IA), normativa autonómica y europea, comparación de coberturas de
medios (solo con autorización escrita: [PERMISO-MEDIOS.md](PERMISO-MEDIOS.md)).

## Fase 7: estado

Hecho:
- `/pensamiento-critico`: método de lectura lateral en cuatro pasos (Wineburg y Caulfield), y
  catálogo con buscador de 13 falacias, 9 sesgos cognitivos y 11 técnicas de manipulación. Cada
  ficha trae definición, ejemplo inventado, cómo reconocerlo, qué hacer, matices (cuándo no es un
  error o qué se discute) y referencias publicadas. Varias fichas enlazan a las herramientas de
  VERITAS (auditoría estadística, datos, BOE, verificador).
- 13 ejercicios con corrección y explicación. Las respuestas no se guardan ni se envían.
- Contenido en `packages/ui/src/content/critical-thinking.ts`; las pruebas comprueban que cada
  concepto cita una referencia existente y que cada ejercicio es coherente.

Reglas del contenido: los ejemplos son inventados y no aluden a personas, partidos ni medios
reales; no se cita ninguna obra sin comprobar que existe.

- `/biblioteca`: 31 obras en cuatro temas (libertad y democracia, ciencia, pensamiento crítico,
  novelas), con criterios de selección visibles y pluralidad explícita (Burke y Paine, Marx y
  Hayek, Rawls y Nozick). Año contrastado con Wikidata y Open Library; enlaces de búsqueda a la
  Biblioteca Nacional, Open Library y Wikidata. Buscador por título o autor.
- Al contrastar se corrigieron tres años de la selección inicial (Locke 1690, Ortega 1929,
  Ramón y Cajal 1899).

- `/historia`: línea del tiempo de las constituciones españolas y los grandes textos de derechos
  (13 hitos, de 1789 a 2000), con filtro España / Internacional. Cada fecha tiene una prueba
  comprobada en directo (`packages/ui/src/history.verify.test.ts`): valor en Wikidata, pie de firma
  del texto original en Wikisource o ficha del BOE. La Constitución de 1978 enlaza al explorador
  jurídico. Se explica qué constituciones no se incluyen y por qué.

- Reflexión del día en el inicio: 12 citas y 17 preguntas para pensar, la misma para todo el
  mundo cada día (hora de Madrid). Las citas son de textos en dominio público, leyes o
  declaraciones oficiales, y cada una se comprueba literalmente en su fuente
  (`packages/ui/src/reflections.verify.test.ts`). Las preguntas las escribe VERITAS, lo dice la
  tarjeta, y enlazan a su ficha de Pensamiento crítico.

## Fase 8: estado

Hecho:
- Explorador `/datos` con 6 indicadores oficiales leídos en directo: paro (EPA), inflación (IPC),
  coste salarial (ETCL), precio de la vivienda (IPV), deuda pública y población (Eurostat).
- Cada gráfico muestra fuente con atribución, código de serie, unidad, periodicidad, periodo,
  fecha de actualización o de consulta, notas de metodología y enlace oficial; datos provisionales
  diferenciados; tabla de datos; recorrido con teclado; comparación en gráficos separados.

- Cuentas públicas (Eurostat `gov_10a_main`): ingresos, gasto total y déficit, en % del PIB.
- Gasto público por funciones (Eurostat `gov_10a_exp`, clasificación COFOG): vejez, sanidad,
  educación y orden público y seguridad, en % del PIB.
- Estos 7 indicadores muestran también la media de la UE-27 del mismo año (pedida a Eurostat con
  los mismos filtros), como dato aparte: no se dibuja en el mismo gráfico.

Pendiente: número de pensionistas y pensión media (Seguridad Social); fecha de actualización de
las series del INE (su API no la incluye en `DATOS_SERIE`); la página de donaciones.

## Skills de Claude Code
Se crean cuando la fase que las usa empieza, para no tener instrucciones decorativas:

| Skill | Fase |
|---|---|
| veritas-ux-ui, veritas-accessibility, veritas-qa | 1 (creadas) |
| veritas-fact-checking, veritas-source-audit | 3 (creadas) |
| veritas-statistical-audit | 4 (creada) |
| veritas-video-analysis | 4 |
| veritas-data-analysis | 8 (creada) |
| veritas-legal-research | 6 (creada) |
| veritas-historical-research | 7 |

# Roadmap

Regla: no se avanza a la siguiente fase con errores importantes en la anterior. Cada fase termina
con pruebas automáticas en verde.

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Auditoría del entorno, arquitectura y plan | ✅ Completada |
| 1 | Monorepositorio, sistema de diseño, componentes, navegación, responsive, esquema de base de datos, variables de entorno, documentación | ✅ Completada (ver «Límites» abajo) |
| 2 | Inicio, buscador, entrada de contenido (texto, enlace, archivos), autenticación y sincronización de preferencias | 🟡 En curso (ver abajo) |
| 3 | Motor de verificación (12 etapas), API, workers, evidencias, citas, informes, historial | Pendiente |
| 4 | Auditoría estadística, OCR, transcripción, vídeo con marcas de tiempo | Pendiente |
| 5 | Conectores BOE, Congreso, INE, datos.gob.es y Eurostat con datos reales (se adelantarán INE y BOE a la Fase 3–4) | Pendiente |
| 6 | Actualidad y explorador legislativo | Pendiente |
| 7 | Historia, pensamiento crítico y biblioteca | Pendiente |
| 8 | Explorador de datos y donaciones | Pendiente |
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
- Los estados de procesamiento y la pantalla de informe con los tres niveles de lectura se
  construirán con el motor (Fase 3), para mostrarlos con datos reales y no simulados.

## Skills de Claude Code
Se crean cuando la fase que las usa empieza, para no tener instrucciones decorativas:

| Skill | Fase |
|---|---|
| veritas-ux-ui, veritas-accessibility, veritas-qa | 1 (creadas) |
| veritas-fact-checking, veritas-source-audit | 3 |
| veritas-statistical-audit, veritas-video-analysis, veritas-data-analysis | 4 |
| veritas-legal-research | 6 |
| veritas-historical-research | 7 |

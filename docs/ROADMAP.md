# Roadmap

Regla: no se avanza a la siguiente fase con errores importantes en la anterior. Cada fase termina
con pruebas automáticas en verde.

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Auditoría del entorno, arquitectura y plan | ✅ Completada |
| 1 | Monorepositorio, sistema de diseño, componentes, navegación, responsive, esquema de base de datos, variables de entorno, documentación | ✅ Completada (ver «Límites» abajo) |
| 2 | Inicio, buscador, entrada de contenido (texto, enlace, archivos), estados de procesamiento, autenticación y sincronización de preferencias | Pendiente |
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

## Skills de Claude Code
Se crean cuando la fase que las usa empieza, para no tener instrucciones decorativas:

| Skill | Fase |
|---|---|
| veritas-ux-ui, veritas-accessibility, veritas-qa | 1 (creadas) |
| veritas-fact-checking, veritas-source-audit | 3 |
| veritas-statistical-audit, veritas-video-analysis, veritas-data-analysis | 4 |
| veritas-legal-research | 6 |
| veritas-historical-research | 7 |

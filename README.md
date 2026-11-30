# VERITAS

**La verdad no tiene partido.** · *No creas. Comprueba.*

Plataforma independiente, gratuita y sin publicidad para verificar afirmaciones, consultar fuentes
oficiales, detectar manipulaciones estadísticas y aprender pensamiento crítico.

> Estado: **Fase 1 — Fundamentos** completada. El motor de verificación todavía no está activo;
> las secciones muestran claramente qué está en desarrollo. Ver [docs/ROADMAP.md](docs/ROADMAP.md).

## Estructura

```
apps/
  web/            Next.js — web pública (SSR, buscadores, PWA)
  app/            React + Vite + Tauri 2 — Windows, macOS, Android, iOS, iPadOS
packages/
  ui/             Componentes y pantallas compartidas (sin dependencia de Next.js)
  design-system/  Colores, temas claro/oscuro, tipografía, utilidades de cristal
  shared/         Navegación, veredictos, marca
  validation/     Esquemas Zod (preferencias, entradas del verificador)
supabase/         Migraciones SQL, RLS, semilla y pruebas de la base de datos
docs/             Arquitectura, base de datos, fuentes, API, seguridad, roadmap
.claude/skills/   Instrucciones de desarrollo para Claude Code
```

## Requisitos

| Herramienta | Uso |
|---|---|
| Node.js ≥ 20.9 y pnpm | Todo el monorepositorio |
| Rust + Visual Studio Build Tools (C++) | Compilar la app de escritorio en Windows |
| Docker Desktop | Supabase local (opcional; las pruebas de BD usan PGlite) |
| Android Studio + JDK 17 | Android (Fase 9) |
| Mac con Xcode | macOS, iPhone y iPad (Fase 9) |

## Comandos

```powershell
pnpm install          # instalar dependencias
pnpm dev:web          # web en http://localhost:3000
pnpm dev:app          # interfaz de la app nativa en http://localhost:1420
pnpm --filter @veritas/app tauri dev     # app de escritorio con recarga en caliente
pnpm --filter @veritas/app tauri build   # instalador de Windows (MSI/EXE)
pnpm test             # pruebas unitarias, de componentes y de base de datos
pnpm typecheck        # comprobación de tipos
pnpm build            # compilar web y app
pnpm e2e              # pruebas de extremo a extremo (Playwright)
```

## Principios

Ver el manifiesto en la sección «Sobre VERITAS» de la aplicación y [CONTRIBUTING.md](docs/CONTRIBUTING.md).
Nunca se inventan fuentes, citas, estadísticas ni respuestas de API. Los datos de demostración, si
alguna vez se usan, se etiquetan como tales.

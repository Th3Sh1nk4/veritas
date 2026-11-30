# Arquitectura

## Visión general

```
              ┌───────────────┐      ┌────────────────────────────────┐
              │  apps/web     │      │  apps/app (Vite + React)        │
              │  Next.js      │      │  empaquetada con Tauri 2 →      │
              │  (web, PWA)   │      │  Windows · macOS · Android · iOS│
              └──────┬────────┘      └───────────────┬────────────────┘
                     │   comparten 100 % de pantallas │
                     └──────────────┬─────────────────┘
                     packages/ui · design-system · shared · validation
                                    │
                       (Fase 2+)    ▼
              ┌───────────────────────────────────────────┐
              │ backend/api (Hono, TypeScript)            │  ← una sola API para todas las apps
              │ backend/workers (cola en Postgres)        │  ← investigaciones largas
              │ backend/media (Python: ffmpeg, OCR, ASR)  │  ← Fase 4
              └──────────────────┬────────────────────────┘
                                 ▼
              Supabase: PostgreSQL + Auth + Storage + RLS
```

## Decisiones

### D1. Monorepositorio con pnpm + Turborepo
Un único repositorio con aplicaciones (`apps/`) y paquetes compartidos (`packages/`). pnpm enlaza
los paquetes internos sin publicarlos; Turborepo ejecuta tareas (build, test) en orden y con caché.

### D2. Next.js solo para la web
Tauri necesita archivos estáticos. Usar Next.js dentro de Tauri obliga a la exportación estática y
anula sus ventajas (SSR, rutas de servidor). Por eso la app nativa es React + Vite.

### D3. Componentes independientes del enrutador
`packages/ui` no importa Next.js ni React Router. Cada app inyecta un adaptador
(`NavigationProvider`: componente de enlace, ruta actual y función `navigate`). Así las pantallas
(`HomeScreen`, `VerifyScreen`…) son idénticas en web, escritorio y móvil.

### D4. Paquetes internos como TypeScript sin compilar
Los paquetes exportan `src/index.ts` directamente. Next.js los transpila (`transpilePackages`) y
Vite los procesa de forma nativa. Menos configuración y ningún paso de compilación intermedio.

### D5. Tauri 2 para escritorio y móvil (con plan B)
Un único proyecto Tauri produce las cinco plataformas nativas. Riesgo: el soporte móvil es más
reciente. Plan B: Capacitor, que reutiliza la misma app Vite sin cambios en la interfaz.

### D6. Supabase + API propia + workers
Supabase aporta base de datos, autenticación, almacenamiento y RLS. Las investigaciones pueden durar
minutos y no deben depender de que la app siga abierta: se encolan y las procesa un worker (Fase 3).
Las funciones Edge de Supabase tienen límites de tiempo que no encajan con ese trabajo.

### D7. Tailwind CSS 4 + tokens propios
El sistema de diseño define variables CSS (`--v-*`) por tema y las expone a Tailwind con `@theme`.
Los valores están duplicados en `tokens.ts` para poder probar el contraste WCAG automáticamente; una
prueba garantiza que ambos coinciden.

### D8. Componentes propios en estilo shadcn/ui
Se usa el mismo enfoque que shadcn/ui (Tailwind + `class-variance-authority` + `tailwind-merge`,
código propio y no una librería cerrada), sin incorporar componentes que todavía no se necesitan.
El menú móvil usa el elemento nativo `<dialog>`, que ya gestiona el foco y la tecla Escape.

### D9. Tipografías locales
Atkinson Hyperlegible Next (texto, diseñada para baja visión) y Source Serif 4 (títulos) se
empaquetan con `@fontsource`: funcionan sin conexión y no hacen peticiones a terceros (RGPD).

## Motor de investigación (Fase 3)
Doce etapas separadas con interfaces propias (extracción, clasificación, planificación,
recuperación, extracción documental, normalización, evaluación, contradicciones, suficiencia,
conclusión, validación de citas, almacenamiento). Adaptadores intercambiables para IA
(`AIProvider`) y búsqueda (`SearchProvider`). Ningún agente autónomo sin límites. El contenido
externo es siempre dato, nunca instrucción.

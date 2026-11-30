---
name: veritas-qa
description: Control de calidad de VERITAS. Usar al terminar cualquier cambio o fase, antes de afirmar que algo funciona, y al añadir pruebas.
---

# VERITAS — QA

## Objetivo
No afirmar que algo funciona sin haberlo comprobado. Cada fase termina en verde.

## Cuándo utilizarla
Antes de dar por terminado un cambio, al cerrar una fase y al tocar la base de datos.

## Procedimiento
1. `pnpm typecheck`
2. `pnpm test` (unitarias, componentes con axe, contraste, base de datos en PGlite)
3. `pnpm build` (web y app)
4. `pnpm e2e` (Playwright contra la web compilada)
5. Revisión visual en el navegador: escritorio y móvil, tema claro y oscuro.
6. Si hay cambios en `apps/app/src-tauri`: `pnpm --filter @veritas/app tauri build --no-bundle` y abrir el ejecutable.

## Dónde va cada prueba
| Qué | Dónde |
|---|---|
| Lógica pura, esquemas | `packages/*/src/*.test.ts` |
| Componentes y pantallas | `packages/ui/src/*.test.tsx` |
| Colores y contraste | `packages/design-system/src/tokens.test.ts` |
| Migraciones, RLS y restricciones | `supabase/tests/*.test.ts` |
| Flujos reales en el navegador | `apps/web/e2e/*.spec.ts` |

## Reglas
- Un error no se oculta ni se silencia una prueba para pasar en verde: se corrige o se documenta.
- Las integraciones externas se prueban contra el servicio real antes de marcarlas como funcionales.
- Informa de los resultados tal como son, incluidos los fallos y lo que no se pudo probar.

## Errores que evitar
- Decir «compila» cuando solo se ha comprobado el tipado.
- Mocks de APIs presentados como integración real.
- Pruebas que dependen del orden de ejecución o de datos de otra prueba sin declararlo.

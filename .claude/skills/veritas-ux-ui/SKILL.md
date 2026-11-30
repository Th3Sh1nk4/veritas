---
name: veritas-ux-ui
description: Diseño de interfaz de VERITAS. Usar al crear o modificar pantallas, componentes, colores, tipografía o navegación en packages/ui, packages/design-system, apps/web o apps/app.
---

# VERITAS — UX/UI

## Objetivo
Interfaz de calidad comercial premium: elegancia editorial, glassmorphism moderado, claridad
informativa. Ni periódico tradicional ni panel empresarial. La búsqueda es protagonista; el inicio no
es un chatbot.

## Cuándo utilizarla
Cualquier cambio visual o de interacción.

## Procedimiento
1. Reutiliza antes de crear: revisa `packages/ui/src/components` y `screens`.
2. Las pantallas viven en `packages/ui/src/screens` y se enrutan en ambas apps
   (`apps/web/src/app`, `apps/app/src/App.tsx`). Nunca dupliques una pantalla por plataforma.
3. Usa solo tokens: `bg-background`, `bg-surface`, `text-foreground`, `text-muted`, `border-border`,
   `border-border-strong`, `bg-primary`, `text-primary-foreground`, `bg-accent`, `text-tone-*`, y las
   utilidades `glass` / `glass-strong`.
4. Si añades un color, añádelo en `tokens.ts` **y** en `theme.css`, y ejecuta
   `pnpm --filter @veritas/design-system test` (contraste WCAG).
5. Revisa el resultado en el navegador: escritorio (≥ 1024 px) y móvil (375 px), tema claro y oscuro.

## Reglas
- Paleta: azul pizarra #293746, marfil #EAE7DF, salvia #A9B7AE, dorado #C7A875, blanco cálido #F5F3ED, gris azulado #667583.
- Ni blanco puro ni negro absoluto como superficies. Ningún color asociado a partidos políticos.
- El dorado es decorativo: no se usa como color de texto sobre fondo claro (no alcanza el contraste).
- Los veredictos siempre llevan icono y etiqueta escrita (`VerdictBadge`), nunca solo color.
- Títulos en serif (Source Serif 4); texto en Atkinson Hyperlegible Next.
- Microinteracciones discretas (≤ 400 ms) y siempre anulables por movimiento reducido.
- Nada importante escondido tras gestos o pasar el ratón por encima.

## Criterios de calidad
- Jerarquía clara en 3 segundos: qué es la pantalla y qué puedo hacer.
- Funciona con texto al 132 % (`data-text-size="muy-grande"`) sin solapamientos.
- Funcionalidades no terminadas: `PlannedFeature`, nunca datos inventados.

## Errores que evitar
- Componentes que importan `next/*` o `react-router` dentro de `packages/ui`.
- Hexadecimales sueltos en clases (`text-[#…]`).
- Desenfoques excesivos que reducen la legibilidad o el rendimiento en móviles.

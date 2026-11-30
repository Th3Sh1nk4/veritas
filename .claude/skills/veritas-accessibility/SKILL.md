---
name: veritas-accessibility
description: Accesibilidad WCAG 2.2 AA de VERITAS, con atención especial a personas mayores. Usar al crear o revisar componentes, formularios, navegación, colores o textos de la interfaz.
---

# VERITAS — Accesibilidad

## Objetivo
WCAG 2.2 AA. Que cualquier persona, incluidas las mayores y las que nunca han usado una herramienta
así, pueda usar VERITAS sin ayuda.

## Cuándo utilizarla
Al crear o modificar cualquier elemento interactivo, texto, color o flujo.

## Procedimiento
1. Estructura semántica: `main`, `nav` con `aria-label`, un `h1` por pantalla y orden de títulos lógico.
2. Controles: etiqueta visible (`<label>`), mínimo 44 × 44 px, foco visible (lo da el sistema de diseño).
3. Errores de formulario: mensaje en lenguaje claro con `role="alert"`, `aria-invalid` y
   `aria-describedby` hacia el mensaje.
4. Comprueba con el teclado: Tab llega a todo, Escape cierra diálogos y el enlace «Saltar al contenido» funciona.
5. Pruebas: añade el caso a `packages/ui/src/ui.test.tsx` (axe) y a `apps/web/e2e` (axe real con contraste).
6. Prueba con texto «Muy grande», alto contraste y movimiento reducido (página Ajustes).

## Reglas
- Contraste ≥ 4,5:1 en texto y ≥ 3:1 en bordes de controles y foco (lo verifican las pruebas de tokens).
- El color nunca es la única señal.
- Iconos decorativos con `aria-hidden="true"`; los botones que solo tienen icono llevan texto accesible.
- Lectura fácil: los tres niveles (resumen, sencilla, completa) cuentan los mismos hechos.
- Textos: frases cortas, sin jerga; «Verificar» mejor que «Ejecutar análisis».

## Criterios de calidad
- Cero infracciones de axe.
- Uso completo con teclado y con lector de pantalla (NVDA/Narrador en Windows, VoiceOver en Apple).

## Errores que evitar
- `outline: none` sin alternativa.
- Texto de marcador de posición como única etiqueta.
- Animaciones que no respetan `prefers-reduced-motion` ni `data-motion="reduced"`.
- Información solo en tooltips.

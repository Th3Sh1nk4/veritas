---
name: veritas-legal-research
description: Explorador legislativo de VERITAS (BoeClient/BoeTextClient en packages/source-connectors y legislation-screen.tsx). Usar al cambiar cómo se buscan, muestran o explican normas, o al añadir fuentes jurídicas (Congreso, boletines autonómicos, EUR-Lex).
---

# VERITAS — Investigación jurídica

## Objetivo
Que cualquier persona pueda leer una norma con su texto original, sus fechas y su situación real, sin
confundir nunca una propuesta con una ley aprobada ni una norma derogada con una vigente.

## Cuándo utilizarla
Cambios en el conector del BOE, en `/legislacion` o al incorporar otra fuente jurídica.

## Procedimiento
1. La situación de una norma se toma SOLO de `/metadatos` (`estatus_derogacion`, `estatus_anulacion`,
   `vigencia_agotada`). En listados, si falta el dato, se muestra «Situación sin confirmar».
2. El texto viene de `/texto/indice` y `/texto/bloque/{id}` (XML). La última versión es la redacción
   vigente consolidada; las anteriores se muestran con su fecha y la norma que las introdujo.
3. Las relaciones vienen de `/analisis` (posteriores = quién la modifica; anteriores = a quién afecta).
4. Captura respuestas reales nuevas en `packages/source-connectors/test/fixtures` y documéntalas.
5. Prueba en vivo: `pnpm --filter @veritas/source-connectors test:live`.

## Reglas
- Aviso visible: carácter informativo, no sustituye asesoramiento jurídico; solo la edición oficial del
  BOE tiene validez (condición de reutilización del BOE).
- Atribución: «Fuente de los datos: Agencia Estatal Boletín Oficial del Estado» con enlace.
- Nunca resumir ni «explicar» una norma sin mostrar el texto original al lado. Las explicaciones en
  lenguaje sencillo esperan al motor de IA y llevarán la misma cita literal.
- Una normativa no consolidada (p. ej. la Orden de 1985 del paro registrado) se localiza con el
  sumario diario del BOE y se cita por su identificador BOE-A-…

## Errores que evitar
- Suponer «vigente» porque una búsqueda devuelve la norma.
- Mostrar la primera versión de un artículo reformado como si fuera la actual.
- Forzar el acceso a fuentes que bloquean peticiones automáticas (Congreso): documentar y buscar alternativa.

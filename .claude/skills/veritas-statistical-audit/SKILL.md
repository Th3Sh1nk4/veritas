---
name: veritas-statistical-audit
description: Auditoría de trampas estadísticas de VERITAS (packages/stats-audit y la pantalla /auditoria-estadistica). Usar al añadir una detección (periodos, inflación, ejes, por habitante, medias…), al cambiar las series oficiales usadas o al revisar cálculos.
---

# VERITAS — Auditoría estadística

## Objetivo
Detectar cuándo datos REALES se presentan de forma que llevan a una conclusión engañosa, con
cálculos exactos y fuentes oficiales, y explicarlo en lenguaje sencillo.

## Cuándo utilizarla
Cambios en `packages/stats-audit`, en `audit-screen.tsx` o en la elección de series del INE/Eurostat.

## Procedimiento
1. Cada detección es una función pura en `packages/stats-audit/src/index.ts` con pruebas que usen
   índices SINTÉTICOS (nombrados como tales) para fijar la fórmula.
2. Las series oficiales se identifican consultando la API (`TABLAS_OPERACION`, `jsCache/…/SERIES_TABLA`,
   `SERIE?tip=A`) y se documentan con su código, base y cobertura. Nunca se supone un código.
3. Comprueba la serie en vivo: base, primer y último dato, años incompletos.
4. La pantalla muestra siempre: fuente con la atribución exigida (`SOURCE_TERMS`), código de serie,
   último dato y enlace a la tabla oficial.
5. Prueba visual con datos reales en el navegador antes de dar algo por terminado.

## Reglas
- Informar, no acusar: un eje truncado o una fecha de inicio favorable no prueban manipulación. Solo
  se marca cuando altera materialmente la interpretación (p. ej. factor de mentira ≥ 1,5 en barras).
- Avisar siempre de periodos incompletos, datos provisionales y cambios de base o metodología.
- Medias anuales para comparar años; nunca un mes suelto contra un año completo sin avisar.
- Números en formato español: punto para miles y coma para decimales (`parseSpanishNumber`).
- Sin gráficos de doble eje. Las cifras principales van en tarjetas de números.

## Series en uso
| Uso | Serie | Notas |
|---|---|---|
| Inflación (IPC general nacional, índice) | INE `IPC290751` (tabla 24077) | Base 2025 (media de 2025 = 100). Mensual desde enero de 2002 |

La serie `IPC251856` (base 2021) dejó de actualizarse en diciembre de 2025: no usar.

## Errores que evitar
- Usar una serie de base antigua que ya no se actualiza.
- Mezclar tasas (puntos porcentuales) con variaciones relativas.
- Leer «1.500» como 1,5.

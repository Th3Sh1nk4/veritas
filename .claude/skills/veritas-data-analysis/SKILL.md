---
name: veritas-data-analysis
description: Explorador de datos de VERITAS (packages/source-connectors/src/indicators.ts, data-screen.tsx, line-chart.tsx). Usar al añadir o cambiar un indicador, al tocar los gráficos o al revisar cómo se presentan las series oficiales.
---

# VERITAS — Explorador de datos

## Objetivo
Mostrar series oficiales con todo lo necesario para interpretarlas bien: fuente, unidad, periodo,
metodología, fecha de actualización y advertencias, sin inventar ni completar datos.

## Cuándo utilizarla
Al añadir un indicador a `INDICATORS`, cambiar `LineChart` o la pantalla `/datos`.

## Procedimiento para añadir un indicador
1. Localiza la serie en la API oficial (INE: `TABLAS_OPERACION/{op}` → `jsCache/ES/SERIES_TABLA/{tabla}` →
   `SERIE/{código}?tip=A`; Eurostat: prueba el conjunto con filtros y `lastTimePeriod`).
2. Comprueba en vivo: base, primer y último dato, tipos de dato (definitivo/avance), huecos.
3. Escribe la descripción en una frase sencilla y notas de «cómo leer este dato» (qué NO mide,
   confusiones habituales). Nada de cifras que no salgan de la fuente.
4. Añade el código y la cobertura a `docs/SOURCES.md`.
5. Ejecuta `pnpm --filter @veritas/source-connectors test:live` (comprueba que todos los indicadores
   tienen datos de 2025 o posteriores) y revisa el gráfico en el navegador.

## Reglas
- Una serie por gráfico. Comparar = gráficos separados (nunca dos escalas en un eje).
- Datos provisionales o de avance siempre diferenciados (trazo discontinuo, punto hueco, texto).
- Tasas: variaciones en puntos porcentuales. Resto: variación porcentual frente al MISMO periodo del
  año anterior.
- Tabla de datos siempre disponible; el gráfico se recorre con el teclado.
- Atribución exacta de `SOURCE_TERMS` y enlace a la página oficial.
- Un tema sin fuente conectada se muestra como pendiente, sin datos.

## Errores que evitar
- Suponer que un código de serie sigue vigente: el INE cambia de base (IPC 2021 → 2025).
- Comparar trimestres con pagas extra con trimestres sin ellas.
- Etiquetar todos los puntos del gráfico (solo el valor final; el resto en la etiqueta y la tabla).

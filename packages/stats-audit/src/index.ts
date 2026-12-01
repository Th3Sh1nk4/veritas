/**
 * Auditoría estadística de VERITAS: cálculos deterministas para detectar trampas habituales
 * con datos reales. No usa IA ni datos inventados: recibe series oficiales y cifras introducidas
 * por la persona usuaria, y explica qué efecto tiene cada decisión estadística o visual.
 *
 * Regla: estas funciones informan, no acusan. Un eje truncado o una fecha de inicio favorable
 * no prueban manipulación por sí solos; se señala cuándo alteran materialmente la interpretación.
 */

export interface Observation {
  /** AAAA-MM-DD (primer día del periodo). */
  date: string;
  value: number | null;
}

export interface Warning {
  code:
    | "incomplete_year"
    | "missing_year"
    | "different_period_length"
    | "provisional_data"
    | "favourable_start"
    | "unfavourable_start"
    | "zero_or_negative_base";
  message: string;
}

const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

// ---------------------------------------------------------------------------------------------
// Porcentajes y puntos porcentuales
// ---------------------------------------------------------------------------------------------

/** Variación porcentual de a → b. null si la base es 0 (no tiene sentido). */
export function percentChange(from: number, to: number): number | null {
  if (from === 0) return null;
  return ((to - from) / Math.abs(from)) * 100;
}

/**
 * Diferencia entre dos tasas (p. ej. paro del 10 % al 12 %): son 2 puntos porcentuales, pero un
 * aumento del 20 %. Confundir ambas cosas es una de las trampas más comunes.
 */
export function compareRates(fromRate: number, toRate: number) {
  const points = toRate - fromRate;
  const relative = percentChange(fromRate, toRate);
  const dir = points > 0 ? "sube" : points < 0 ? "baja" : "no cambia";
  return {
    points: round(points, 2),
    relativePercent: relative === null ? null : round(relative, 1),
    explanation:
      points === 0
        ? "La tasa no cambia."
        : `La tasa ${dir} ${fmt(Math.abs(points), 2)} puntos porcentuales` +
          (relative === null ? "." : `, lo que equivale a un ${dir === "sube" ? "aumento" : "descenso"} relativo del ${fmt(Math.abs(relative), 1)} %.`) +
          " Ambas cifras son correctas, pero no son intercambiables: decir «ha subido un " +
          `${fmt(Math.abs(relative ?? 0), 1)} %» cuando se habla de una tasa puede exagerar (o minimizar) el cambio.`,
  };
}

// ---------------------------------------------------------------------------------------------
// Medias anuales y periodos incompletos
// ---------------------------------------------------------------------------------------------

export interface YearAverage {
  year: number;
  value: number;
  months: number;
  complete: boolean;
}

/** Media anual de una serie mensual. Indica si el año está completo (12 meses con dato). */
export function annualAverage(obs: Observation[], year: number): YearAverage | null {
  const values = obs.filter((o) => o.date.startsWith(`${year}-`) && o.value !== null).map((o) => o.value as number);
  if (values.length === 0) return null;
  return { year, value: values.reduce((a, b) => a + b, 0) / values.length, months: values.length, complete: values.length === 12 };
}

export function availableYears(obs: Observation[]): number[] {
  return [...new Set(obs.filter((o) => o.value !== null).map((o) => Number(o.date.slice(0, 4))))].sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------------------------
// Nominal frente a real (poder adquisitivo)
// ---------------------------------------------------------------------------------------------

export interface RealChangeInput {
  amountFrom: number;
  yearFrom: number;
  amountTo: number;
  yearTo: number;
  /** Índice de precios mensual (p. ej. IPC general del INE). */
  priceIndex: Observation[];
}

export interface RealChangeResult {
  nominalChangePercent: number;
  priceChangePercent: number;
  realChangePercent: number;
  /** La cantidad inicial expresada en euros del año final («euros de hoy»). */
  amountFromInToPrices: number;
  /** Diferencia de poder adquisitivo en euros del año final. */
  purchasingPowerDifference: number;
  verdict: "gains" | "losses" | "unchanged";
  summary: string;
  warnings: Warning[];
  priceFrom: YearAverage;
  priceTo: YearAverage;
}

export class StatsInputError extends Error {}

const fmt = (x: number, d = 1) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
const euros = (x: number) => x.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

/**
 * Compara dos cantidades de distintos años descontando la inflación (medias anuales del índice).
 * Cambio real = (final / inicial) / (precios finales / precios iniciales) − 1.
 */
export function realChange(input: RealChangeInput): RealChangeResult {
  const { amountFrom, amountTo, yearFrom, yearTo, priceIndex } = input;
  if (!(amountFrom > 0) || !(amountTo >= 0)) throw new StatsInputError("Las cantidades deben ser positivas.");
  if (yearFrom === yearTo) throw new StatsInputError("Elige dos años distintos.");
  const priceFrom = annualAverage(priceIndex, yearFrom);
  const priceTo = annualAverage(priceIndex, yearTo);
  const years = availableYears(priceIndex);
  if (!priceFrom || !priceTo) {
    throw new StatsInputError(
      `No hay datos de precios para ${!priceFrom ? yearFrom : yearTo}. Años disponibles: ${years[0]}–${years[years.length - 1]}.`,
    );
  }

  const warnings: Warning[] = [];
  for (const p of [priceFrom, priceTo]) {
    if (!p.complete)
      warnings.push({
        code: "incomplete_year",
        message: `${p.year} solo tiene datos de ${p.months} meses: se usa la media de esos meses. El resultado puede cambiar cuando se complete el año.`,
      });
  }

  const priceRatio = priceTo.value / priceFrom.value;
  const nominal = (amountTo / amountFrom - 1) * 100;
  const price = (priceRatio - 1) * 100;
  const real = (amountTo / amountFrom / priceRatio - 1) * 100;
  const fromInTo = amountFrom * priceRatio;
  const diff = amountTo - fromInTo;
  const verdict = Math.abs(real) < 0.05 ? "unchanged" : real > 0 ? "gains" : "losses";

  const later = yearTo > yearFrom;
  const summary =
    `Entre ${Math.min(yearFrom, yearTo)} y ${Math.max(yearFrom, yearTo)}, la cantidad ${nominal >= 0 ? "sube" : "baja"} un ${fmt(Math.abs(nominal))} % en euros corrientes, ` +
    `mientras que los precios ${price >= 0 ? "suben" : "bajan"} un ${fmt(Math.abs(price))} %. ` +
    (verdict === "unchanged"
      ? "El poder adquisitivo se mantiene prácticamente igual."
      : `En términos reales, el poder adquisitivo ${verdict === "gains" ? "aumenta" : "disminuye"} un ${fmt(Math.abs(real))} %. `) +
    (later && verdict !== "unchanged"
      ? `Para comprar lo mismo que ${euros(amountFrom)} en ${yearFrom}, en ${yearTo} harían falta ${euros(fromInTo)}.`
      : "");

  return {
    nominalChangePercent: round(nominal, 2),
    priceChangePercent: round(price, 2),
    realChangePercent: round(real, 2),
    amountFromInToPrices: round(fromInTo, 2),
    purchasingPowerDifference: round(diff, 2),
    verdict,
    summary,
    warnings,
    priceFrom,
    priceTo,
  };
}

/**
 * Sensibilidad a la fecha de inicio: ¿cambia mucho la conclusión si se empieza un año antes o
 * después? Si el año elegido da el resultado más extremo entre los cercanos, se avisa (sin acusar).
 */
export function startYearSensitivity(input: RealChangeInput, window = 2) {
  const years = availableYears(input.priceIndex);
  const alternatives: { yearFrom: number; priceChangePercent: number }[] = [];
  const toAvg = annualAverage(input.priceIndex, input.yearTo);
  if (!toAvg) return { alternatives, warning: null as Warning | null };
  for (let y = input.yearFrom - window; y <= input.yearFrom + window; y++) {
    if (y === input.yearTo || !years.includes(y)) continue;
    const from = annualAverage(input.priceIndex, y);
    if (!from) continue;
    alternatives.push({ yearFrom: y, priceChangePercent: round((toAvg.value / from.value - 1) * 100, 2) });
  }
  const chosen = alternatives.find((a) => a.yearFrom === input.yearFrom);
  let warning: Warning | null = null;
  if (chosen && alternatives.length >= 3) {
    const values = alternatives.map((a) => a.priceChangePercent);
    const spread = Math.max(...values) - Math.min(...values);
    if (spread >= 2) {
      if (chosen.priceChangePercent === Math.max(...values))
        warning = {
          code: "favourable_start",
          message: `Empezar en ${input.yearFrom} da la mayor subida de precios entre los años cercanos. Comprueba si el resultado se mantiene con otras fechas.`,
        };
      else if (chosen.priceChangePercent === Math.min(...values))
        warning = {
          code: "unfavourable_start",
          message: `Empezar en ${input.yearFrom} da la menor subida de precios entre los años cercanos. Comprueba si el resultado se mantiene con otras fechas.`,
        };
    }
  }
  return { alternatives, warning };
}

// ---------------------------------------------------------------------------------------------
// Gráficos: eje vertical truncado
// ---------------------------------------------------------------------------------------------

export interface AxisInput {
  chart: "bars" | "line";
  valueFrom: number;
  valueTo: number;
  /** Valor en el que empieza el eje vertical del gráfico. */
  axisStart: number;
}

export interface AxisResult {
  actualChangePercent: number;
  /** Cambio aparente de altura entre las dos barras/puntos tal como se dibujan. */
  visualChangePercent: number;
  /** Factor de mentira de Tufte: efecto en el gráfico / efecto en los datos. 1 = fiel. */
  lieFactor: number | null;
  /** true si la presentación altera materialmente la interpretación. */
  material: boolean;
  explanation: string;
}

/**
 * Evalúa el efecto de un eje que no empieza en cero.
 * En gráficos de BARRAS la longitud de la barra representa el valor, así que un eje truncado
 * exagera las diferencias. En gráficos de LÍNEAS un eje ajustado al rango de los datos es una
 * práctica habitual y legítima para ver la evolución: se informa del efecto, pero no se marca.
 */
export function axisDistortion(input: AxisInput): AxisResult {
  const { valueFrom, valueTo, axisStart, chart } = input;
  if (valueFrom <= 0 || valueTo <= 0) throw new StatsInputError("Esta herramienta necesita dos valores positivos.");
  if (axisStart < 0) throw new StatsInputError("El inicio del eje no puede ser negativo en esta herramienta.");
  if (axisStart >= Math.min(valueFrom, valueTo)) throw new StatsInputError("El eje debe empezar por debajo del menor de los dos valores.");

  const actual = (valueTo / valueFrom - 1) * 100;
  const visual = ((valueTo - axisStart) / (valueFrom - axisStart) - 1) * 100;
  const lie = actual === 0 ? null : visual / actual;
  const material = chart === "bars" && lie !== null && Math.abs(lie) >= 1.5;

  const times = lie === null ? "" : `${fmt(Math.abs(lie), 1)} veces`;
  let explanation: string;
  if (axisStart === 0) explanation = "El eje empieza en cero: las alturas son proporcionales a los valores.";
  else if (chart === "bars")
    explanation = material
      ? `Los datos cambian un ${fmt(Math.abs(actual))} %, pero las barras parecen cambiar un ${fmt(Math.abs(visual))} %: la diferencia se ve ${times} mayor de lo que es. En un gráfico de barras, el eje debería empezar en cero.`
      : `El eje no empieza en cero, pero el efecto es pequeño (la diferencia se ve ${times} la real).`;
  else
    explanation = `En un gráfico de líneas es habitual que el eje no empiece en cero para ver mejor la evolución. Aun así, ten en cuenta que el cambio real es del ${fmt(Math.abs(actual))} %, aunque visualmente parezca del ${fmt(Math.abs(visual))} %.`;

  return {
    actualChangePercent: round(actual, 2),
    visualChangePercent: round(visual, 2),
    lieFactor: lie === null ? null : round(lie, 2),
    material,
    explanation,
  };
}

// ---------------------------------------------------------------------------------------------
// Totales frente a valores por habitante
// ---------------------------------------------------------------------------------------------

/** Compara la evolución de un total con la de ese mismo total por habitante. */
export function perCapitaComparison(i: { totalFrom: number; totalTo: number; populationFrom: number; populationTo: number }) {
  if (!(i.populationFrom > 0 && i.populationTo > 0)) throw new StatsInputError("La población debe ser positiva.");
  const total = percentChange(i.totalFrom, i.totalTo);
  const perCapita = percentChange(i.totalFrom / i.populationFrom, i.totalTo / i.populationTo);
  const population = percentChange(i.populationFrom, i.populationTo);
  return {
    totalChangePercent: total === null ? null : round(total, 2),
    perCapitaChangePercent: perCapita === null ? null : round(perCapita, 2),
    populationChangePercent: population === null ? null : round(population, 2),
    explanation:
      total !== null && perCapita !== null
        ? `El total ${total >= 0 ? "sube" : "baja"} un ${fmt(Math.abs(total))} %, pero por habitante ${perCapita >= 0 ? "sube" : "baja"} un ${fmt(Math.abs(perCapita))} % porque la población cambia un ${fmt(population ?? 0)} %.`
        : "No se puede calcular con una base de cero.",
  };
}

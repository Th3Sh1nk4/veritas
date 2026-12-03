import { EurostatClient } from "./eurostat";
import type { SourceId } from "./http";
import { IneClient } from "./ine";

/**
 * Catálogo de indicadores del explorador de datos.
 * Cada código se ha comprobado en vivo (2026-12-02) contra la API oficial: ver docs/SOURCES.md.
 * Las notas de metodología explican en lenguaje sencillo qué mide la serie y qué NO mide.
 */

export type Frequency = "monthly" | "quarterly" | "annual";

interface BaseIndicator {
  id: string;
  title: string;
  topic: string;
  /** Qué mide, en una frase. */
  description: string;
  unit: string;
  /** Formato de los valores al mostrarlos. */
  format: "percent" | "euros" | "index" | "people" | "thousands";
  frequency: Frequency;
  /** Notas de metodología y advertencias de interpretación. */
  notes: string[];
  /** Página oficial donde consultar la serie. */
  officialUrl: string;
}

export type Indicator =
  | (BaseIndicator & { source: "ine"; seriesCode: string; since: string })
  | (BaseIndicator & {
      source: "eurostat";
      dataset: string;
      filters: Record<string, string>;
      datasetCode: string;
      /** Mostrar también el valor de la Unión Europea (27 países) del mismo año, con los mismos filtros. */
      euComparison?: boolean;
    });

/** Código de Eurostat para la media de la Unión Europea de 27 países (desde 2020). */
export const EU_GEO = "EU27_2020";

const PUBLIC_ACCOUNTS_NOTES = [
  "Incluye todas las Administraciones Públicas: Estado, comunidades autónomas, ayuntamientos y Seguridad Social.",
  "Es un porcentaje del PIB: puede bajar aunque el dinero en euros suba, si la economía crece más deprisa.",
  "En 2020 el PIB cayó con la pandemia, y eso por sí solo eleva los porcentajes del PIB de ese año: compáralo con cuidado.",
];

const COFOG_NOTES = [
  "Gasto clasificado por funciones según la clasificación internacional COFOG, la misma para todos los países de la UE, lo que permite compararlos.",
  ...PUBLIC_ACCOUNTS_NOTES,
  "Es solo gasto público: no incluye lo que pagan las familias o las empresas de su bolsillo (seguros, centros privados).",
  "Eurostat publica estos datos con más retraso que los totales: el último año suele ser provisional.",
];

function cofog(id: string, title: string, code: string, description: string, notes: string[]): Indicator {
  return {
    id,
    title,
    topic: "Gasto público",
    description,
    unit: "% del PIB",
    format: "percent",
    frequency: "annual",
    source: "eurostat",
    dataset: "gov_10a_exp",
    datasetCode: `gov_10a_exp (${code})`,
    filters: { geo: "ES", unit: "PC_GDP", sector: "S13", na_item: "TE", cofog99: code },
    euComparison: true,
    notes: [...notes, ...COFOG_NOTES],
    officialUrl: "https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table",
  };
}

function mainAggregate(id: string, title: string, item: string, description: string, notes: string[]): Indicator {
  return {
    id,
    title,
    topic: "Cuentas públicas",
    description,
    unit: "% del PIB",
    format: "percent",
    frequency: "annual",
    source: "eurostat",
    dataset: "gov_10a_main",
    datasetCode: `gov_10a_main (${item})`,
    filters: { geo: "ES", unit: "PC_GDP", sector: "S13", na_item: item },
    euComparison: true,
    notes: [
      ...notes,
      ...PUBLIC_ACCOUNTS_NOTES,
      "Datos de Eurostat según las cuentas nacionales (SEC 2010), comparables entre países de la UE.",
    ],
    officialUrl: "https://ec.europa.eu/eurostat/databrowser/view/gov_10a_main/default/table",
  };
}

export const INDICATORS: Indicator[] = [
  {
    id: "paro",
    title: "Tasa de paro",
    topic: "Empleo",
    description: "Porcentaje de personas que buscan trabajo y no lo tienen, sobre el total de personas que trabajan o buscan trabajo.",
    unit: "% de la población activa",
    format: "percent",
    frequency: "quarterly",
    source: "ine",
    seriesCode: "EPA423474",
    since: "2002-01-01",
    notes: [
      "Procede de la Encuesta de Población Activa (EPA), una encuesta trimestral a hogares.",
      "No es lo mismo que el paro registrado en las oficinas de empleo (SEPE), que cuenta las personas inscritas como demandantes. Las dos cifras se publican y suelen confundirse.",
      "Es una tasa: su variación se expresa en puntos porcentuales.",
      "Hay debate sobre cómo afecta el aumento de contratos fijos discontinuos a las cifras de paro. Lo analizamos con datos oficiales en el caso de estudio de la auditoría estadística.",
    ],
    officialUrl: "https://www.ine.es/jaxiT3/Tabla.htm?t=65219",
  },
  {
    id: "fijos-discontinuos",
    title: "Asalariados fijos discontinuos",
    topic: "Empleo",
    description:
      "Personas asalariadas con contrato indefinido que trabajan solo en determinadas épocas del año (temporadas o periodos intermitentes).",
    unit: "miles de personas asalariadas",
    format: "thousands",
    frequency: "quarterly",
    source: "ine",
    seriesCode: "EPA416748",
    since: "2002-01-01",
    notes: [
      "Encuesta de Población Activa (EPA): asalariados con contrato «de duración indefinida: discontinuo».",
      "La reforma laboral de diciembre de 2021 (Real Decreto-ley 32/2021, BOE-A-2021-21788) reescribió el artículo 16 del Estatuto de los Trabajadores y amplió los usos de este contrato, por ejemplo a trabajos intermitentes y contratas.",
      "Hay mucha variación entre trimestres: compara siempre el mismo trimestre de años distintos (en verano trabajan más personas con este contrato).",
      "Es un dato de personas asalariadas, no de personas que buscan empleo: no muestra cuántas están sin trabajar fuera de temporada.",
    ],
    officialUrl: "https://www.ine.es/jaxiT3/Tabla.htm?t=65197",
  },
  {
    id: "inflacion",
    title: "Inflación (IPC)",
    topic: "Precios",
    description: "Cuánto han subido los precios de consumo respecto al mismo mes del año anterior.",
    unit: "% de variación anual",
    format: "percent",
    frequency: "monthly",
    source: "ine",
    seriesCode: "IPC290750",
    since: "1962-01-01",
    notes: [
      "Índice de Precios de Consumo del INE, base 2025.",
      "El último dato suele ser un avance (indicador adelantado) que se revisa al publicarse el definitivo.",
      "Que la inflación baje no significa que los precios bajen: significa que suben más despacio.",
    ],
    officialUrl: "https://www.ine.es/jaxiT3/Tabla.htm?t=76134",
  },
  {
    id: "salarios",
    title: "Coste salarial por trabajador",
    topic: "Salarios",
    description: "Lo que las empresas pagan de media en salario bruto por trabajador y mes.",
    unit: "euros por trabajador y mes",
    format: "euros",
    frequency: "quarterly",
    source: "ine",
    seriesCode: "ETCL1527",
    since: "2008-01-01",
    notes: [
      "Encuesta Trimestral de Coste Laboral (ETCL): industria, construcción y servicios.",
      "Incluye las pagas extraordinarias, por eso hay picos en algunos trimestres: compara siempre el mismo trimestre de años distintos.",
      "Son euros corrientes, sin descontar la inflación. Para saber si se gana poder adquisitivo, usa la herramienta «¿Han subido de verdad?».",
      "Es una media: no muestra cómo se reparten los salarios (unos pocos sueldos altos suben la media).",
    ],
    officialUrl: "https://www.ine.es/jaxiT3/Tabla.htm?t=6038",
  },
  {
    id: "vivienda",
    title: "Precio de la vivienda",
    topic: "Vivienda",
    description: "Evolución del precio de las viviendas compradas, nuevas y de segunda mano.",
    unit: "índice (media de 2025 = 100)",
    format: "index",
    frequency: "quarterly",
    source: "ine",
    seriesCode: "IPV1209",
    since: "2007-01-01",
    notes: [
      "Índice de Precios de Vivienda (IPV) del INE, base 2025, a partir de compraventas notariales.",
      "Un índice no es un precio en euros: 110 significa un 10 % más caro que la media de 2025.",
      "Es una media nacional: los precios cambian mucho entre comunidades y ciudades.",
    ],
    officialUrl: "https://www.ine.es/jaxiT3/Tabla.htm?t=80270",
  },
  {
    id: "deuda",
    title: "Deuda pública",
    topic: "Cuentas públicas",
    description: "Deuda de todas las Administraciones Públicas en relación con el tamaño de la economía (PIB).",
    unit: "% del PIB",
    format: "percent",
    frequency: "quarterly",
    source: "eurostat",
    dataset: "gov_10q_ggdebt",
    datasetCode: "gov_10q_ggdebt",
    filters: { geo: "ES", unit: "PC_GDP", sector: "S13", na_item: "GD" },
    notes: [
      "Datos de Eurostat según el Protocolo de Déficit Excesivo (criterio de Maastricht), comparables entre países de la UE.",
      "Un porcentaje del PIB puede bajar aunque la deuda en euros suba, si la economía crece más deprisa.",
    ],
    officialUrl: "https://ec.europa.eu/eurostat/databrowser/view/gov_10q_ggdebt/default/table",
  },
  {
    id: "poblacion",
    title: "Población",
    topic: "Demografía",
    description: "Número de personas residentes en España a 1 de enero de cada año.",
    unit: "personas",
    format: "people",
    frequency: "annual",
    source: "eurostat",
    dataset: "demo_pjan",
    datasetCode: "demo_pjan",
    filters: { geo: "ES", age: "TOTAL", sex: "T" },
    notes: [
      "Datos de Eurostat elaborados a partir de las cifras oficiales de población que facilita el INE.",
      "Útil para pasar de totales a valores por habitante: un total puede crecer y el valor por persona bajar.",
    ],
    officialUrl: "https://ec.europa.eu/eurostat/databrowser/view/demo_pjan/default/table",
  },
  mainAggregate(
    "ingresos-publicos",
    "Ingresos públicos",
    "TR",
    "Todo lo que ingresan las Administraciones Públicas en un año (impuestos, cotizaciones sociales y otros ingresos), en relación con el PIB.",
    ["La mayor parte son impuestos y cotizaciones sociales."],
  ),
  mainAggregate(
    "gastos-publicos",
    "Gasto público total",
    "TE",
    "Todo lo que gastan las Administraciones Públicas en un año, en relación con el PIB.",
    ["Incluye los intereses de la deuda, además de servicios, prestaciones e inversiones."],
  ),
  mainAggregate(
    "deficit",
    "Déficit o superávit público",
    "B9",
    "Diferencia entre lo que ingresan y lo que gastan las Administraciones Públicas en un año. Un valor negativo es déficit; uno positivo, superávit.",
    [
      "Las normas fiscales europeas toman como referencia un déficit máximo del 3 % del PIB.",
      "El déficit de cada año se financia con más deuda: por eso la deuda en euros puede seguir subiendo aunque el déficit baje.",
    ],
  ),
  cofog(
    "gasto-vejez",
    "Gasto público en vejez",
    "GF1002",
    "Gasto público en pensiones de jubilación y en otras prestaciones y servicios para personas mayores, en relación con el PIB.",
    [
      "Incluye las pensiones de jubilación y servicios como la atención a mayores. Las pensiones de viudedad y la mayoría de las de incapacidad se cuentan en otras funciones de la clasificación.",
      "Por eso no coincide con el «gasto en pensiones» que publica la Seguridad Social, que suma todos los tipos de pensión.",
    ],
  ),
  cofog(
    "gasto-sanidad",
    "Gasto público en sanidad",
    "GF07",
    "Gasto público en hospitales, atención primaria, medicamentos y salud pública, en relación con el PIB.",
    [],
  ),
  cofog(
    "gasto-educacion",
    "Gasto público en educación",
    "GF09",
    "Gasto público en todos los niveles educativos, desde infantil hasta la universidad, en relación con el PIB.",
    [],
  ),
  cofog(
    "gasto-seguridad",
    "Gasto público en orden público y seguridad",
    "GF03",
    "Gasto público en policía, bomberos y protección civil, tribunales de justicia y prisiones, en relación con el PIB.",
    ["No incluye la defensa (Fuerzas Armadas), que es otra función."],
  ),
];

/** Temas del explorador que aún no tienen fuente conectada (se muestran como pendientes, sin datos). */
export const PENDING_TOPICS = ["Pensiones: número de pensionistas y pensión media (Seguridad Social)"] as const;

export interface IndicatorPoint {
  /** AAAA-MM-DD, inicio del periodo. */
  date: string;
  /** Etiqueta del periodo en español: «oct 2026», «T3 2026», «2025». */
  label: string;
  value: number;
  /** Dato provisional, avance o estimado según la fuente. */
  provisional: boolean;
}

export interface IndicatorData {
  indicator: Indicator;
  points: IndicatorPoint[];
  /** Fecha de actualización publicada por la fuente, si la ofrece. */
  sourceUpdated: string | null;
  retrievedAt: string;
  source: SourceId;
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function periodLabel(date: string, frequency: Frequency): string {
  const [y, m] = [Number(date.slice(0, 4)), Number(date.slice(5, 7))];
  if (frequency === "annual") return String(y);
  if (frequency === "quarterly") return `T${Math.floor((m - 1) / 3) + 1} ${y}`;
  return `${MONTHS[m - 1]} ${y}`;
}

/** Eurostat: «2026-Q2» → 2026-04-01; «2026-09» → 2026-09-01; «2025» → 2025-01-01. */
export function eurostatTimeToDate(t: string): string | null {
  let m = t.match(/^(\d{4})-Q([1-4])$/);
  if (m) return `${m[1]}-${String((Number(m[2]) - 1) * 3 + 1).padStart(2, "0")}-01`;
  m = t.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-01`;
  m = t.match(/^(\d{4})$/);
  return m ? `${m[1]}-01-01` : null;
}

/** Descarga los datos de un indicador desde su fuente oficial. */
export async function loadIndicator(
  indicator: Indicator,
  clients: { ine?: IneClient; eurostat?: EurostatClient } = {},
): Promise<IndicatorData> {
  const retrievedAt = new Date().toISOString();
  if (indicator.source === "ine") {
    const s = await (clients.ine ?? new IneClient()).getSeriesData(indicator.seriesCode, { from: indicator.since });
    return {
      indicator,
      source: "ine",
      sourceUpdated: null,
      retrievedAt,
      points: s.points
        .filter((p): p is typeof p & { value: number } => p.value !== null)
        .map((p) => ({
          date: p.date,
          label: periodLabel(p.date, indicator.frequency),
          value: p.value,
          // En Tempus3, el tipo de dato 1 es «Definitivo»; cualquier otro (avance, provisional) se marca.
          provisional: p.dataTypeId !== null && p.dataTypeId !== 1,
        })),
    };
  }
  const d = await (clients.eurostat ?? new EurostatClient()).getDataset(indicator.dataset, indicator.filters);
  const points: IndicatorPoint[] = [];
  for (const o of d.observations) {
    const date = eurostatTimeToDate(o.key.time ?? "");
    if (!date || o.value === null) continue;
    points.push({
      date,
      label: periodLabel(date, indicator.frequency),
      value: o.value,
      provisional: o.status !== null && /[pe]/i.test(o.status),
    });
  }
  points.sort((a, b) => a.date.localeCompare(b.date));
  return { indicator, source: "eurostat", sourceUpdated: d.updated, retrievedAt, points };
}

export interface EuReference {
  label: string;
  value: number;
  provisional: boolean;
}

/**
 * Valor de la UE-27 para el mismo periodo que el último dato de España (o el último disponible si
 * Eurostat aún no lo tiene). Devuelve null si el indicador no admite comparación.
 */
export async function loadEuReference(
  indicator: Indicator,
  spainLastDate: string,
  client: EurostatClient = new EurostatClient(),
): Promise<EuReference | null> {
  if (indicator.source !== "eurostat" || !indicator.euComparison) return null;
  const d = await client.getDataset(indicator.dataset, { ...indicator.filters, geo: EU_GEO });
  const points = d.observations
    .map((o) => ({ date: eurostatTimeToDate(o.key.time ?? ""), value: o.value, status: o.status }))
    .filter((o): o is { date: string; value: number; status: string | null } => o.date !== null && o.value !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const match = points.find((p) => p.date === spainLastDate) ?? points.at(-1);
  if (!match) return null;
  return {
    label: periodLabel(match.date, indicator.frequency),
    value: match.value,
    provisional: match.status !== null && /[pe]/i.test(match.status),
  };
}

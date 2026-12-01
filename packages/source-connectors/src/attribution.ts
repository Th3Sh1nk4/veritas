import type { SourceId } from "./http";

/**
 * Condiciones de reutilización de cada fuente (leídas en sus avisos legales el 2026-12-01).
 * Cada dato que VERITAS muestre de estas fuentes debe ir acompañado de su atribución.
 */
export interface SourceTerms {
  licence: string;
  licenceUrl: string | null;
  /** Texto de atribución cuando el dato se muestra sin modificar. */
  attribution: string;
  /** Texto de atribución cuando el dato se ha procesado (cálculos, gráficos propios). */
  derivedAttribution: string;
  link: string;
  conditions: string[];
  termsUrl: string;
}

export const SOURCE_TERMS: Record<SourceId, SourceTerms> = {
  boe: {
    licence: "Condiciones de reutilización de la Agencia Estatal BOE (resolución de 27 de junio de 2024)",
    licenceUrl: null,
    attribution: "Fuente de los datos: Agencia Estatal Boletín Oficial del Estado",
    derivedAttribution: "Basado en datos de la Agencia Estatal Boletín Oficial del Estado",
    link: "https://www.boe.es",
    conditions: [
      "No desnaturalizar el sentido de la información ni sugerir carácter oficial.",
      "Los textos consolidados deben indicar que son de carácter meramente informativo; solo las ediciones electrónicas del BOE/BORME son oficiales.",
      "No sugerir que la Agencia patrocina o apoya la reutilización.",
      "Indicar la fecha de la última actualización cuando el original la incluya.",
      "Cumplir el RGPD y la LOPDGDD si hay datos personales.",
    ],
    termsUrl: "https://www.boe.es/informacion/aviso_legal/index.php",
  },
  ine: {
    licence: "Creative Commons Reconocimiento 4.0 (CC BY 4.0)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    attribution: "Fuente: Sitio web del INE: www.ine.es",
    derivedAttribution: "Elaboración propia con datos extraídos del sitio web del INE: www.ine.es",
    link: "https://www.ine.es",
    conditions: [
      "Solo se autoriza la reutilización de información cuya fuente original sea el propio INE.",
      "Indicar la fecha de la última actualización cuando el original la incluya.",
      "No sugerir que el INE participa, patrocina o apoya la reutilización.",
    ],
    termsUrl: "https://www.ine.es/dyngs/AYU/index.htm?cid=125",
  },
  eurostat: {
    licence: "Reutilización autorizada citando la fuente (Creative Commons Attribution 4.0 para el contenido editorial)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    attribution: "Fuente: Eurostat",
    derivedAttribution: "Elaboración propia con datos de Eurostat",
    link: "https://ec.europa.eu/eurostat",
    conditions: [
      "Citar el conjunto de datos y la fecha de acceso.",
      "Algunos datos de fuentes no europeas o de países fuera de la UE/AELC/candidatos pueden no permitir uso comercial.",
    ],
    termsUrl: "https://ec.europa.eu/eurostat/en/help/copyright-notice",
  },
  "datos-gob-es": {
    licence: "Condiciones generales de reutilización (Ley 37/2007 y RD 1495/2011); cada conjunto de datos indica su propia licencia",
    licenceUrl: null,
    attribution:
      "Origen de los datos: Secretaría de Estado de Digitalización e Inteligencia Artificial del Ministerio para la Transformación Digital y de la Función Pública",
    derivedAttribution: "Elaboración propia con datos del catálogo datos.gob.es",
    link: "https://datos.gob.es",
    conditions: [
      "No desnaturalizar el sentido de la información.",
      "Indicar la fecha de la última actualización cuando el original la incluya.",
      "Mantener los metadatos de fecha de actualización y condiciones de reutilización.",
      "Respetar la licencia propia de cada conjunto de datos (campo «license»).",
    ],
    termsUrl: "https://datos.gob.es/es/aviso-legal",
  },
};

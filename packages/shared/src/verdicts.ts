/**
 * Clasificaciones del verificador.
 * Cada veredicto tiene etiqueta, icono y explicación: el color nunca es la única señal.
 * "Sin clasificar" existe a propósito: no todas las afirmaciones necesitan etiqueta.
 */
export const VERDICTS = [
  "verificado",
  "falso",
  "enganoso",
  "parcialmente-cierto",
  "fuera-de-contexto",
  "no-demostrado",
  "desactualizado",
  "opinion",
  "evidencia-insuficiente",
] as const;

export type Verdict = (typeof VERDICTS)[number];

export type VerdictIcon =
  | "check-circle"
  | "x-circle"
  | "alert-triangle"
  | "circle-half"
  | "crop"
  | "help-circle"
  | "clock"
  | "message"
  | "minus-circle";

export interface VerdictInfo {
  label: string;
  /** Explicación en lenguaje sencillo, pensada para cualquier persona. */
  plain: string;
  icon: VerdictIcon;
  /** Token semántico de color definido en el sistema de diseño. */
  tone: "positive" | "negative" | "warning" | "partial" | "context" | "neutral" | "dated";
}

export const VERDICT_INFO: Record<Verdict, VerdictInfo> = {
  verificado: {
    label: "Verificado",
    plain: "Las pruebas disponibles respaldan la afirmación.",
    icon: "check-circle",
    tone: "positive",
  },
  falso: {
    label: "Falso",
    plain: "Las pruebas disponibles contradicen la afirmación.",
    icon: "x-circle",
    tone: "negative",
  },
  enganoso: {
    label: "Engañoso",
    plain: "Usa datos reales, pero de una forma que lleva a una conclusión equivocada.",
    icon: "alert-triangle",
    tone: "warning",
  },
  "parcialmente-cierto": {
    label: "Parcialmente cierto",
    plain: "Una parte es correcta y otra no, o le faltan matices importantes.",
    icon: "circle-half",
    tone: "partial",
  },
  "fuera-de-contexto": {
    label: "Fuera de contexto",
    plain: "El contenido es real, pero se presenta en un contexto que cambia su significado.",
    icon: "crop",
    tone: "context",
  },
  "no-demostrado": {
    label: "No demostrado",
    plain: "No hay pruebas suficientes para afirmarlo. Eso no significa que sea falso.",
    icon: "help-circle",
    tone: "neutral",
  },
  desactualizado: {
    label: "Desactualizado",
    plain: "Fue cierto en su momento, pero los datos o la situación han cambiado.",
    icon: "clock",
    tone: "dated",
  },
  opinion: {
    label: "Opinión",
    plain: "Es una valoración personal, no un hecho que se pueda comprobar.",
    icon: "message",
    tone: "neutral",
  },
  "evidencia-insuficiente": {
    label: "Evidencia insuficiente",
    plain: "Con la información disponible no es posible llegar a una conclusión.",
    icon: "minus-circle",
    tone: "neutral",
  },
};

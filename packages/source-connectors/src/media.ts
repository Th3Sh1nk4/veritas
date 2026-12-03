/**
 * Directorio de medios de comunicación de ámbito nacional y regional.
 *
 * Solo se enlaza a la PORTADA de cada medio: varios (El Mundo, ABC, Europa Press) solo autorizan
 * enlaces a su página principal, y la mayoría reserva sus derechos sobre titulares y textos
 * (revisión de condiciones del 2026-12-02, ver docs/SOURCES.md). No se reproducen titulares ni
 * extractos hasta contar con autorización expresa de un conjunto plural de medios.
 *
 * Orden alfabético. No incluye valoraciones de credibilidad ni etiquetas ideológicas.
 */
export type MediaKind = "agencia" | "prensa" | "radio" | "television";

export interface MediaOutlet {
  name: string;
  url: string;
  kind: MediaKind;
  /** Titularidad pública (no implica valoración). */
  publicBroadcaster?: boolean;
}

export const MEDIA_KIND_LABEL: Record<MediaKind, string> = {
  agencia: "Agencia de noticias",
  prensa: "Prensa",
  radio: "Radio",
  television: "Televisión",
};

export const MEDIA_DIRECTORY: MediaOutlet[] = [
  { name: "20minutos", url: "https://www.20minutos.es", kind: "prensa" },
  { name: "ABC", url: "https://www.abc.es", kind: "prensa" },
  { name: "Antena 3 Noticias", url: "https://www.antena3.com/noticias/", kind: "television" },
  { name: "Cadena SER", url: "https://cadenaser.com", kind: "radio" },
  { name: "COPE", url: "https://www.cope.es", kind: "radio" },
  { name: "Diario de Sevilla", url: "https://www.diariodesevilla.es", kind: "prensa" },
  { name: "EFE", url: "https://efe.com", kind: "agencia" },
  { name: "El Confidencial", url: "https://www.elconfidencial.com", kind: "prensa" },
  { name: "El Correo", url: "https://www.elcorreo.com", kind: "prensa" },
  { name: "El Español", url: "https://www.elespanol.com", kind: "prensa" },
  { name: "El Mundo", url: "https://www.elmundo.es", kind: "prensa" },
  { name: "El País", url: "https://elpais.com", kind: "prensa" },
  { name: "El Periódico", url: "https://www.elperiodico.com", kind: "prensa" },
  { name: "elDiario.es", url: "https://www.eldiario.es", kind: "prensa" },
  { name: "Europa Press", url: "https://www.europapress.es", kind: "agencia" },
  { name: "infoLibre", url: "https://www.infolibre.es", kind: "prensa" },
  { name: "La Razón", url: "https://www.larazon.es", kind: "prensa" },
  { name: "La Vanguardia", url: "https://www.lavanguardia.com", kind: "prensa" },
  { name: "La Voz de Galicia", url: "https://www.lavozdegalicia.es", kind: "prensa" },
  { name: "laSexta Noticias", url: "https://www.lasexta.com/noticias/", kind: "television" },
  { name: "Libertad Digital", url: "https://www.libertaddigital.com", kind: "prensa" },
  { name: "Público", url: "https://www.publico.es", kind: "prensa" },
  { name: "RTVE Noticias", url: "https://www.rtve.es/noticias/", kind: "television", publicBroadcaster: true },
  { name: "Telecinco Noticias", url: "https://www.telecinco.es/noticias/", kind: "television" },
  { name: "The Objective", url: "https://theobjective.com", kind: "prensa" },
  { name: "Vozpópuli", url: "https://www.vozpopuli.com", kind: "prensa" },
];

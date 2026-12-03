/**
 * Definición única de las secciones de VERITAS.
 * La web (Next.js) y las apps nativas (Tauri) generan su navegación a partir de aquí.
 * Los iconos se referencian por nombre para no acoplar este paquete a React.
 */
export type SectionId =
  | "inicio"
  | "verificar"
  | "actualidad"
  | "legislacion"
  | "historia"
  | "pensamiento-critico"
  | "biblioteca"
  | "datos"
  | "donaciones"
  | "ajustes"
  | "cuenta"
  | "auditoria"
  | "acerca";

export type SectionIcon =
  | "home"
  | "search-check"
  | "newspaper"
  | "scale"
  | "landmark"
  | "brain"
  | "library"
  | "chart"
  | "heart"
  | "settings"
  | "user"
  | "info";

export interface Section {
  id: SectionId;
  /** Ruta absoluta, idéntica en web y apps nativas. */
  path: string;
  label: string;
  /** Frase breve y comprensible para cualquier persona. */
  description: string;
  icon: SectionIcon;
  /** Fase del roadmap en la que la sección pasa a tener funcionalidad real. */
  availableInPhase: number;
}

export const SECTIONS: Record<SectionId, Section> = {
  inicio: {
    id: "inicio",
    path: "/",
    label: "Inicio",
    description: "Página principal de VERITAS.",
    icon: "home",
    availableInPhase: 2,
  },
  verificar: {
    id: "verificar",
    path: "/verificar",
    label: "Verificar",
    description: "Comprueba una afirmación, noticia, enlace, imagen, documento o vídeo.",
    icon: "search-check",
    availableInPhase: 3,
  },
  actualidad: {
    id: "actualidad",
    path: "/actualidad",
    label: "Actualidad",
    description: "Lo publicado hoy en el BOE, los últimos datos oficiales y el acceso a los medios de comunicación.",
    icon: "newspaper",
    availableInPhase: 6,
  },
  legislacion: {
    id: "legislacion",
    path: "/legislacion",
    label: "Legislación",
    description: "Leyes, normas y votaciones explicadas con su texto original, fechas y vigencia.",
    icon: "scale",
    availableInPhase: 6,
  },
  historia: {
    id: "historia",
    path: "/historia",
    label: "Historia",
    description: "Las constituciones españolas y los grandes textos de derechos, con fechas comprobadas y enlaces a los documentos originales.",
    icon: "landmark",
    availableInPhase: 7,
  },
  "pensamiento-critico": {
    id: "pensamiento-critico",
    path: "/pensamiento-critico",
    label: "Pensamiento crítico",
    description: "Aprende a reconocer sesgos, falacias y técnicas de manipulación con ejercicios prácticos.",
    icon: "brain",
    availableInPhase: 7,
  },
  biblioteca: {
    id: "biblioteca",
    path: "/biblioteca",
    label: "Biblioteca",
    description: "Libros y autores fundamentales sobre libertad, democracia, ciencia y pensamiento crítico.",
    icon: "library",
    availableInPhase: 7,
  },
  datos: {
    id: "datos",
    path: "/datos",
    label: "Datos y transparencia",
    description: "Series estadísticas oficiales con su fuente, unidad, metodología y fecha de actualización.",
    icon: "chart",
    availableInPhase: 8,
  },
  donaciones: {
    id: "donaciones",
    path: "/donaciones",
    label: "Donaciones",
    description: "VERITAS es gratuita y sin publicidad. Consulta cómo se financia y en qué se gasta.",
    icon: "heart",
    availableInPhase: 8,
  },
  ajustes: {
    id: "ajustes",
    path: "/ajustes",
    label: "Ajustes",
    description: "Tamaño del texto, tema claro u oscuro, movimiento y nivel de lectura.",
    icon: "settings",
    availableInPhase: 1,
  },
  auditoria: {
    id: "auditoria",
    path: "/auditoria-estadistica",
    label: "Auditoría estadística",
    description: "Comprueba con datos oficiales si una cifra o un gráfico cuentan toda la verdad.",
    icon: "chart",
    availableInPhase: 4,
  },
  cuenta: {
    id: "cuenta",
    path: "/cuenta",
    label: "Mi cuenta",
    description: "Opcional. Guarda tus ajustes y, más adelante, tus investigaciones en todos tus dispositivos.",
    icon: "user",
    availableInPhase: 2,
  },
  acerca: {
    id: "acerca",
    path: "/acerca",
    label: "Sobre VERITAS",
    description: "Manifiesto, principios y forma de trabajar.",
    icon: "info",
    availableInPhase: 1,
  },
};

/** Orden de la navegación principal. */
export const PRIMARY_NAV: readonly SectionId[] = [
  "inicio",
  "verificar",
  "actualidad",
  "legislacion",
  "historia",
  "pensamiento-critico",
  "biblioteca",
  "datos",
];

/** Navegación secundaria (siempre visible, separada de la principal). */
export const SECONDARY_NAV: readonly SectionId[] = ["cuenta", "ajustes", "donaciones", "acerca"];

/** Accesos rápidos de la barra inferior en móvil (el cuarto botón abre el menú completo). */
export const MOBILE_TAB_NAV: readonly SectionId[] = ["inicio", "verificar", "actualidad"];

/** Devuelve la sección activa para una ruta dada. */
export function sectionForPath(pathname: string): Section | undefined {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return SECTIONS.inicio;
  // Los informes de investigación forman parte del apartado «Verificar».
  if (clean.startsWith("/investigacion/")) return SECTIONS.verificar;
  return Object.values(SECTIONS).find(
    (s) => s.path !== "/" && (clean === s.path || clean.startsWith(`${s.path}/`)),
  );
}

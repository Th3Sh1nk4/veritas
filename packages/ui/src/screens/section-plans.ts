import type { SectionId } from "@veritas/shared";

/** Qué incluirá cada sección cuando esté disponible (según el roadmap aprobado). */
export const SECTION_PLANS: Partial<Record<SectionId, { title: string; items: readonly string[] }>> = {
  verificar: {
    title: "Motor de verificación",
    items: [
      "Separación de hechos, opiniones, predicciones y acusaciones",
      "Búsqueda de documentos originales y fuentes oficiales",
      "Evidencias a favor y en contra, con enlace a cada fuente",
      "Clasificación con nivel de confianza y limitaciones",
      "Auditoría de trampas estadísticas y gráficos engañosos",
      "Análisis de imágenes, PDF, audio y vídeo con marcas de tiempo",
    ],
  },
  actualidad: {
    title: "Agregador de medios",
    items: [
      "Titular, autor, medio, fecha y enlace al original",
      "Diferencia entre noticia, opinión, editorial y entrevista",
      "Comparación de la cobertura de un mismo acontecimiento",
      "Sin copiar artículos ni eludir muros de pago",
    ],
  },
  legislacion: {
    title: "Explorador jurídico",
    items: [
      "Constitución española y legislación consolidada (BOE)",
      "Estado de cada norma: en tramitación, vigente o derogada",
      "Votaciones y diarios de sesiones",
      "Texto original, referencia normativa y fechas de vigencia",
    ],
  },
  historia: {
    title: "Biblioteca histórica",
    items: [
      "Contexto, cronología, personajes y decisiones",
      "Consecuencias positivas y negativas documentadas",
      "Controversias historiográficas, sin equidistancias fabricadas",
      "Documentos originales y bibliografía",
    ],
  },
  "pensamiento-critico": {
    title: "Aprender a pensar",
    items: [
      "Sesgos cognitivos, falacias y propaganda",
      "Ejercicios: analizar titulares y detectar omisiones",
      "Diferenciar hechos y opiniones",
      "Sin evaluar ni perfilar la ideología de nadie",
    ],
  },
  biblioteca: {
    title: "Libros y autores",
    items: [
      "Sinopsis, contexto, temas y preguntas para reflexionar",
      "Reflexiones diarias con autor, obra y fuente de atribución",
      "Atribuciones dudosas señaladas como tales",
      "Respeto a los derechos de autor",
    ],
  },
  datos: {
    title: "Explorador de datos públicos",
    items: [
      "Desempleo, inflación, salarios, vivienda, deuda y pensiones",
      "Fuente, periodo, unidad y metodología en cada gráfico",
      "Series históricas y comparación de indicadores",
      "Datos del INE, Eurostat y datos.gob.es",
    ],
  },
};

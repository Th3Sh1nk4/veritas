/**
 * Lectura de texto en imágenes (OCR) dentro del propio dispositivo, con Tesseract (tesseract.js).
 *
 * - La imagen NO se sube a ningún servidor: el reconocimiento se hace en un proceso en segundo plano
 *   del navegador o de la app.
 * - El motor y el modelo de español se sirven desde el propio VERITAS (carpeta /ocr, copiada al
 *   compilar por scripts/copy-ocr-assets.mjs), no desde un CDN.
 * - El resultado es una lectura automática: puede tener errores y la persona debe revisarla antes
 *   de verificarla.
 */

export interface OcrResult {
  text: string;
  /** Confianza media de Tesseract, de 0 a 100. */
  confidence: number;
}

export type OcrProgress = (percent: number) => void;
export type Recognizer = (image: Blob, onProgress?: OcrProgress) => Promise<OcrResult>;

/** Formatos de imagen que el motor sabe leer (HEIC no: lo descodifica solo Safari). */
export const OCR_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Limpia el texto reconocido: une guiones de final de línea y quita espacios sobrantes. */
export function cleanOcrText(raw: string): string {
  return raw
    .replace(/\r/g, "")
    .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function createTesseractRecognizer(basePath = "/ocr"): Recognizer {
  return async (image, onProgress) => {
    const { createWorker, OEM } = await import("tesseract.js");
    const worker = await createWorker("spa", OEM.LSTM_ONLY, {
      workerPath: `${basePath}/worker.min.js`,
      corePath: basePath,
      langPath: `${basePath}/lang`,
      // Cargar el proceso desde su archivo (y no desde un blob:) permite una política de seguridad estricta.
      workerBlobURL: false,
      // El modelo ya viene en la app: no hace falta guardarlo aparte en el almacenamiento del navegador.
      cacheMethod: "none",
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") onProgress?.(Math.round(m.progress * 100));
      },
    });
    try {
      const { data } = await worker.recognize(image);
      return { text: cleanOcrText(data.text), confidence: Math.round(data.confidence) };
    } finally {
      await worker.terminate();
    }
  };
}

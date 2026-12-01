/**
 * Validación de archivos para el verificador.
 *
 * El tipo se determina por la FIRMA del contenido (primeros bytes), no por la extensión ni por el
 * tipo MIME que declara el navegador, que se pueden falsear. Esta comprobación en el cliente solo
 * sirve para dar respuesta inmediata: el servidor repetirá la validación (Fase 4).
 */

export type FileCategory = "image" | "pdf" | "audio" | "video";

export interface DetectedFileType {
  category: FileCategory;
  mime: string;
  /** Nombre comprensible para mostrar a la persona usuaria. */
  label: string;
}

const MB = 1024 * 1024;

/** Límites de tamaño por categoría. La duración máxima de audio/vídeo la comprobará el servidor. */
export const FILE_SIZE_LIMITS: Record<FileCategory, number> = {
  image: 15 * MB,
  pdf: 30 * MB,
  audio: 100 * MB,
  video: 500 * MB,
};

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  image: "imagen o captura",
  pdf: "documento PDF",
  audio: "audio",
  video: "vídeo",
};

/** Bytes que hay que leer del principio del archivo para detectar su tipo. */
export const FILE_HEADER_BYTES = 64;

/** Atributo `accept` del selector de archivos (orientativo: la validación real es por firma). */
export const FILE_INPUT_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,application/pdf,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,video/mp4,video/quicktime,video/webm,.heic,.m4a,.mov";

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((b, i) => bytes[offset + i] === b);
}

/** Detecta el tipo real a partir de los primeros bytes. Devuelve null si no es un formato admitido. */
export function detectFileType(bytes: Uint8Array): DetectedFileType | null {
  if (bytes.length < 4) return null;

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { category: "image", mime: "image/jpeg", label: "Imagen JPEG" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { category: "image", mime: "image/png", label: "Imagen PNG" };
  if (ascii(bytes, 0, 4) === "GIF8") return { category: "image", mime: "image/gif", label: "Imagen GIF" };
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP")
    return { category: "image", mime: "image/webp", label: "Imagen WebP" };
  if (ascii(bytes, 0, 5) === "%PDF-") return { category: "pdf", mime: "application/pdf", label: "Documento PDF" };
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WAVE")
    return { category: "audio", mime: "audio/wav", label: "Audio WAV" };
  if (ascii(bytes, 0, 3) === "ID3" || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0 && ((bytes[1] ?? 0) & 0x06) !== 0))
    return { category: "audio", mime: "audio/mpeg", label: "Audio MP3" };

  // Contenedores ISO BMFF (MP4, MOV, M4A, HEIC): "ftyp" en la posición 4 y la marca a continuación.
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    if (brand === "qt  ") return { category: "video", mime: "video/quicktime", label: "Vídeo MOV" };
    if (brand === "M4A " || brand === "M4B ") return { category: "audio", mime: "audio/mp4", label: "Audio M4A" };
    if (["heic", "heix", "mif1", "msf1", "heim", "heis"].includes(brand))
      return { category: "image", mime: "image/heic", label: "Imagen HEIC" };
    return { category: "video", mime: "video/mp4", label: "Vídeo MP4" };
  }

  // WebM (EBML con DocType "webm").
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]) && ascii(bytes, 0, bytes.length).includes("webm"))
    return { category: "video", mime: "video/webm", label: "Vídeo WebM" };

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toLocaleString("es-ES", { maximumFractionDigits: 0 })} KB`;
  return `${(bytes / MB).toLocaleString("es-ES", { maximumFractionDigits: 1 })} MB`;
}

export type FileValidationResult =
  | { ok: true; type: DetectedFileType; size: number; name: string }
  | { ok: false; error: string };

/** Valida un archivo a partir de su nombre, tamaño y primeros bytes. */
export function validateFile(input: { name: string; size: number; header: Uint8Array }): FileValidationResult {
  if (input.size === 0) return { ok: false, error: "El archivo está vacío." };
  const type = detectFileType(input.header);
  if (!type) {
    return {
      ok: false,
      error:
        "Este tipo de archivo no se admite. Puedes subir imágenes (JPEG, PNG, WebP, HEIC), documentos PDF, audio (MP3, WAV, M4A) o vídeo (MP4, MOV, WebM).",
    };
  }
  const limit = FILE_SIZE_LIMITS[type.category];
  if (input.size > limit) {
    return {
      ok: false,
      error: `El archivo ocupa ${formatFileSize(input.size)}. El máximo para ${CATEGORY_LABELS[type.category]} es ${formatFileSize(limit)}.`,
    };
  }
  return { ok: true, type, size: input.size, name: input.name };
}

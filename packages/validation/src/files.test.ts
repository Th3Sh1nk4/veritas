import { describe, expect, it } from "vitest";
import { FILE_SIZE_LIMITS, detectFileType, formatFileSize, validateFile } from "./files";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

const pad = (b: Uint8Array) => {
  const out = new Uint8Array(64);
  out.set(b);
  return out;
};

describe("detección del tipo real de archivo", () => {
  it.each([
    ["JPEG", pad(bytes([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg"],
    ["PNG", pad(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png"],
    ["GIF", pad(bytes("GIF89a")), "image/gif"],
    ["WebP", pad(bytes("RIFF", [0, 0, 0, 0], "WEBP")), "image/webp"],
    ["PDF", pad(bytes("%PDF-1.7")), "application/pdf"],
    ["WAV", pad(bytes("RIFF", [0, 0, 0, 0], "WAVE")), "audio/wav"],
    ["MP3 con ID3", pad(bytes("ID3", [4, 0])), "audio/mpeg"],
    ["MP3 sin ID3", pad(bytes([0xff, 0xfb, 0x90, 0x00])), "audio/mpeg"],
    ["MP4", pad(bytes([0, 0, 0, 0x20], "ftyp", "isom")), "video/mp4"],
    ["MOV", pad(bytes([0, 0, 0, 0x14], "ftyp", "qt  ")), "video/quicktime"],
    ["M4A", pad(bytes([0, 0, 0, 0x20], "ftyp", "M4A ")), "audio/mp4"],
    ["HEIC", pad(bytes([0, 0, 0, 0x18], "ftyp", "heic")), "image/heic"],
    ["WebM", pad(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84], "webm")), "video/webm"],
  ])("%s", (_, header, mime) => {
    expect(detectFileType(header)?.mime).toBe(mime);
  });

  it("no se deja engañar por la extensión: un ejecutable renombrado a .pdf se rechaza", () => {
    const exe = pad(bytes("MZ", [0x90, 0x00]));
    const result = validateFile({ name: "informe.pdf", size: 1000, header: exe });
    expect(result.ok).toBe(false);
  });

  it("rechaza HTML y SVG (posible contenido activo)", () => {
    expect(detectFileType(pad(bytes("<!DOCTYPE html>")))).toBeNull();
    expect(detectFileType(pad(bytes("<svg xmlns=")))).toBeNull();
  });

  it("rechaza una cabecera de 1 byte", () => {
    expect(detectFileType(bytes([0xff]))).toBeNull();
  });
});

describe("validación de archivos", () => {
  const png = pad(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  it("acepta un archivo admitido dentro del límite", () => {
    const r = validateFile({ name: "captura.png", size: 2_000_000, header: png });
    expect(r.ok && r.type.category).toBe("image");
  });

  it("rechaza archivos vacíos", () => {
    expect(validateFile({ name: "a.png", size: 0, header: png })).toEqual({ ok: false, error: "El archivo está vacío." });
  });

  it("rechaza archivos que superan el límite con un mensaje comprensible", () => {
    const r = validateFile({ name: "foto.png", size: FILE_SIZE_LIMITS.image + 1, header: png });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/El máximo para imagen o captura es 15 MB/);
  });
});

describe("formato de tamaños", () => {
  it("usa unidades y separadores españoles", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe("1,5 MB");
  });
});

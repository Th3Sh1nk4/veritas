import {
  FILE_HEADER_BYTES,
  FILE_INPUT_ACCEPT,
  FILE_SIZE_LIMITS,
  formatFileSize,
  validateFile,
  type DetectedFileType,
} from "@veritas/validation";
import { FileAudio, FileImage, FileText, FileVideo, Upload, X } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { cn } from "../lib/cn";
import { Button } from "./button";

export interface ValidFile {
  file: File;
  type: DetectedFileType;
}

const CATEGORY_ICONS = { image: FileImage, pdf: FileText, audio: FileAudio, video: FileVideo } as const;

async function readHeader(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, FILE_HEADER_BYTES).arrayBuffer());
}

/**
 * Selector de archivos accesible: botón grande con texto, y arrastrar y soltar como alternativa.
 * Valida el tipo real (firma del contenido) y el tamaño antes de aceptar el archivo.
 */
export function FilePicker({
  value,
  onChange,
}: {
  value: ValidFile | null;
  onChange: (value: ValidFile | null) => void;
}) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setChecking(true);
    setError(null);
    try {
      const result = validateFile({ name: file.name, size: file.size, header: await readHeader(file) });
      if (result.ok) onChange({ file, type: result.type });
      else {
        onChange(null);
        setError(result.error);
      }
    } catch {
      onChange(null);
      setError("No se ha podido leer el archivo. Prueba a elegirlo de nuevo.");
    } finally {
      setChecking(false);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handle(event.dataTransfer.files[0]);
  }

  if (value) {
    const Icon = CATEGORY_ICONS[value.type.category];
    return (
      <div className="glass-strong flex flex-wrap items-center gap-4 rounded-2xl p-4">
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Icon aria-hidden="true" className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold" title={value.file.name}>
            {value.file.name}
          </p>
          <p className="text-muted">
            {value.type.label} · {formatFileSize(value.file.size)}
          </p>
        </div>
        <Button variant="secondary" onClick={() => onChange(null)}>
          <X aria-hidden="true" />
          Quitar archivo
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "glass-strong flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
          dragging ? "border-foreground" : "border-border-strong/60",
          error && "border-tone-negative",
        )}
      >
        <Upload aria-hidden="true" className="size-8 text-muted" />
        <label
          htmlFor={inputId}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-primary px-6 text-lg font-semibold text-primary-foreground shadow-card has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ring"
        >
          {checking ? "Comprobando archivo…" : "Elegir archivo"}
          <input
            id={inputId}
            type="file"
            accept={FILE_INPUT_ACCEPT}
            className="sr-only"
            aria-describedby={error ? `${errorId} ${hintId}` : hintId}
            aria-invalid={error ? true : undefined}
            disabled={checking}
            onChange={(e) => {
              void handle(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <p id={hintId} className="text-muted">
          O arrástralo aquí. Imágenes y capturas (hasta {formatFileSize(FILE_SIZE_LIMITS.image)}), PDF (hasta{" "}
          {formatFileSize(FILE_SIZE_LIMITS.pdf)}), audio (hasta {formatFileSize(FILE_SIZE_LIMITS.audio)}) y vídeo (hasta{" "}
          {formatFileSize(FILE_SIZE_LIMITS.video)}).
        </p>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 font-semibold text-tone-negative">
          {error}
        </p>
      )}
    </div>
  );
}

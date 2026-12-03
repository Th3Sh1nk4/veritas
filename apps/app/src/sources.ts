import { isTauri } from "@tauri-apps/api/core";
import { fetch as nativeFetch } from "@tauri-apps/plugin-http";
import { webProxyOptions, type HttpOptions, type SourceId } from "@veritas/source-connectors";
import { createSourceClients } from "@veritas/ui";

/**
 * En la app instalada, las fuentes oficiales se consultan desde la parte nativa de Tauri: no
 * dependen de que el organismo permita consultas desde un navegador (CORS). Las direcciones
 * permitidas están limitadas en src-tauri/capabilities/default.json.
 * Abierta en un navegador normal (desarrollo con `pnpm dev`), usa el intermediario de Vite.
 */
function options(): Partial<Record<SourceId, HttpOptions>> {
  if (!isTauri()) return webProxyOptions();
  const native: HttpOptions = { fetchImpl: nativeFetch as typeof fetch };
  return { boe: native, ine: native, eurostat: native, "datos-gob-es": native };
}

export const sources = createSourceClients(options());

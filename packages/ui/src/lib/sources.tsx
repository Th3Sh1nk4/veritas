import {
  BoeClient,
  BoeTextClient,
  DatosGobClient,
  EurostatClient,
  IneClient,
  type HttpOptions,
  type SourceId,
} from "@veritas/source-connectors";
import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Clientes de las fuentes oficiales que usan las pantallas.
 * Cada app decide cómo se conectan: la web pasa por su intermediario (/api/fuentes/…) y la app
 * nativa hace las peticiones desde Tauri. Así una pantalla no depende de que un organismo
 * permita consultas directas desde el navegador.
 */
export interface SourceClients {
  boe: BoeClient;
  boeText: BoeTextClient;
  ine: IneClient;
  eurostat: EurostatClient;
  datosGob: DatosGobClient;
}

export function createSourceClients(options: Partial<Record<SourceId, HttpOptions>> = {}): SourceClients {
  return {
    boe: new BoeClient(options.boe),
    boeText: new BoeTextClient(options.boe),
    ine: new IneClient(options.ine),
    eurostat: new EurostatClient(options.eurostat),
    datosGob: new DatosGobClient(options["datos-gob-es"]),
  };
}

const SourcesContext = createContext<SourceClients | null>(null);
let fallback: SourceClients | null = null;

export function SourcesProvider({ value, children }: { value: SourceClients; children: ReactNode }) {
  return <SourcesContext.Provider value={value}>{children}</SourcesContext.Provider>;
}

/** Clientes del contexto; sin proveedor, conexión directa (útil en pruebas). */
export function useSources(): SourceClients {
  const ctx = useContext(SourcesContext);
  return useMemo(() => ctx ?? (fallback ??= createSourceClients()), [ctx]);
}

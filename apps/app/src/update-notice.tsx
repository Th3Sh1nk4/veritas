import { isTauri } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { Button, GlassCard } from "@veritas/ui";
import { useEffect, useState } from "react";

type State =
  | { kind: "idle" }
  | { kind: "available"; update: Update }
  | { kind: "installing"; percent: number | null }
  | { kind: "error"; message: string };

/**
 * Al abrir la app comprueba si hay una versión nueva publicada. La actualización solo se instala
 * si está firmada con la clave de VERITAS (clave pública en tauri.conf.json) y la persona lo acepta.
 * Sin conexión o sin versión nueva no muestra nada.
 */
export function UpdateNotice() {
  const [state, setState] = useState<State>({ kind: "idle" });

  useEffect(() => {
    if (!isTauri() || import.meta.env.DEV) return;
    let active = true;
    check()
      .then((update) => {
        if (active && update) setState({ kind: "available", update });
      })
      .catch(() => {
        // Sin conexión o servidor de actualizaciones no disponible: se reintenta en el próximo arranque.
      });
    return () => {
      active = false;
    };
  }, []);

  async function install(update: Update) {
    let total = 0;
    let done = 0;
    setState({ kind: "installing", percent: null });
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") total = event.data.contentLength ?? 0;
        if (event.event === "Progress") {
          done += event.data.chunkLength;
          setState({ kind: "installing", percent: total ? Math.min(100, Math.round((done / total) * 100)) : null });
        }
      });
      await relaunch();
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }

  if (state.kind === "idle") return null;
  return (
    <GlassCard strong className="mb-6" role="region" aria-label="Actualización de VERITAS">
      {state.kind === "available" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            <strong>Hay una versión nueva de VERITAS ({state.update.version}).</strong> Se instala en unos segundos y la app se vuelve a abrir.
          </p>
          <div className="flex gap-2">
            <Button onClick={() => install(state.update)}>Actualizar ahora</Button>
            <Button variant="secondary" onClick={() => setState({ kind: "idle" })}>
              Más tarde
            </Button>
          </div>
        </div>
      )}
      {state.kind === "installing" && (
        <p role="status">Descargando la actualización{state.percent !== null ? `: ${state.percent} %` : "…"}</p>
      )}
      {state.kind === "error" && (
        <p role="alert">No se pudo instalar la actualización. Se volverá a intentar la próxima vez que abras VERITAS. ({state.message})</p>
      )}
    </GlassCard>
  );
}

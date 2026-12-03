import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const SOURCE_ORIGINS = {
  ine: "https://servicios.ine.es",
  eurostat: "https://ec.europa.eu",
  boe: "https://www.boe.es",
  "datos-gob-es": "https://datos.gob.es",
};

// Tauri fija TAURI_DEV_HOST cuando se desarrolla en un dispositivo móvil físico.
const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
    // Solo al abrir la app en un navegador durante el desarrollo: las mismas rutas que el
    // intermediario de la web. La app instalada usa el HTTP nativo de Tauri.
    proxy: Object.fromEntries(
      Object.entries(SOURCE_ORIGINS).map(([id, origin]) => [
        `/api/fuentes/${id}`,
        { target: origin, changeOrigin: true, rewrite: (p: string) => p.slice(`/api/fuentes/${id}`.length) },
      ]),
    ),
  },
  // Mismo archivo .env.local (raíz del monorepositorio) y mismos nombres que la web.
  // Solo se exponen variables públicas: NEXT_PUBLIC_*, VITE_* y TAURI_ENV_*.
  envDir: "../..",
  envPrefix: ["VITE_", "TAURI_ENV_", "NEXT_PUBLIC_"],
  build: {
    // WebView2 (Windows) y WKWebView (macOS/iOS) modernos.
    target: process.env.TAURI_ENV_PLATFORM === "windows" ? "chrome111" : "safari16",
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});

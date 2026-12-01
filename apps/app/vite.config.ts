import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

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

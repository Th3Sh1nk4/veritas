import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

// Un único archivo de configuración para todo el monorepositorio: C:\dev\veritas\.env.local
// Next.js ya ha cargado (y guardado en caché) las variables de apps/web antes de leer este archivo;
// sin forceReload (4.º argumento) la lectura de la raíz se ignora en silencio.
const { combinedEnv } = loadEnvConfig(
  fileURLToPath(new URL("../..", import.meta.url)),
  process.env.NODE_ENV !== "production",
  console,
  true,
);

/**
 * Cabeceras de seguridad básicas. La política CSP estricta (con nonce para los scripts
 * en línea de Next.js) se implementará en la fase de seguridad; ver docs/SECURITY.md.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // Los paquetes internos se publican como TypeScript sin compilar.
  transpilePackages: ["@veritas/ui", "@veritas/api-client", "@veritas/stats-audit", "@veritas/source-connectors", "@veritas/shared", "@veritas/validation", "@veritas/design-system"],
  poweredByHeader: false,
  // Solo las dos variables PÚBLICAS de Supabase se incrustan en el código del navegador.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: combinedEnv.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: combinedEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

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
  transpilePackages: ["@veritas/ui", "@veritas/shared", "@veritas/validation", "@veritas/design-system"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/source-serif-4";
import "./globals.css";

import { BRAND } from "@veritas/shared";
import { PREFERENCES_BOOT_SCRIPT } from "@veritas/ui/boot-script";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — ${BRAND.motto}`, template: `%s · ${BRAND.name}` },
  description:
    "Plataforma independiente y gratuita para verificar afirmaciones, consultar fuentes oficiales y aprender pensamiento crítico.",
  applicationName: BRAND.name,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EAE7DF" },
    { media: "(prefers-color-scheme: dark)", color: "#1F2A36" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // Los atributos data-* de <html> los fija el script de arranque antes de pintar.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOT_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

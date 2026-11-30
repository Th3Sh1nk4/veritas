import { BRAND } from "@veritas/shared";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} — ${BRAND.motto}`,
    short_name: BRAND.name,
    description: "Verificación independiente, fuentes oficiales y pensamiento crítico.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#EAE7DF",
    theme_color: "#293746",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

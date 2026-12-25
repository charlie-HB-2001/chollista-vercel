import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Permite añadir la web a la pantalla de inicio del móvil. `minimal-ui` mantiene a la vista la dirección y el botón de volver. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "es-ES",
    start_url: "/",
    id: "/",
    display: "minimal-ui",
    background_color: "#f3f6fb",
    theme_color: "#f3f6fb",
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/iconos/icono-adaptable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Chollos", url: "/chollos" },
      { name: "Favoritos", url: "/favoritos" },
    ],
  };
}

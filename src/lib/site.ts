function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const site = {
  name: "Chollista",
  tagline: "Productos que merecen la pena y ofertas de Amazon, elegidos con criterio.",
  description:
    "Chollista selecciona productos de Amazon España que recomendamos de verdad y ofertas puntuales que merece la pena mirar. Sin ruido, sin precios inventados.",
  /**
   * Dominio público. Orden: NEXT_PUBLIC_SITE_URL (tu dominio), el dominio de
   * producción que Vercel asigna automáticamente, y localhost en desarrollo.
   */
  url: siteUrl(),
  locale: "es_ES",
};

export const nav = [
  { href: "/", label: "Inicio" },
  { href: "/favoritos", label: "Favoritos" },
  { href: "/chollos", label: "Chollos" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
] as const;

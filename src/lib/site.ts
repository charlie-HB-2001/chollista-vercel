function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const site = {
  name: "Chollista",
  tagline: "Productos y ofertas de Amazon España, ordenados por categorías.",
  description:
    "Chollista reúne productos y ofertas de Amazon España por categorías, para que encuentres antes lo que buscas.",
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

/** Dirección de la ficha de un producto. */
export const productPath = (product: { slug: string }) => `/producto/${product.slug}`;

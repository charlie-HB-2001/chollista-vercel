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

/** Invitación al grupo de Telegram. Si se anula en Telegram, hay que cambiarla aquí. */
export const TELEGRAM_GROUP = "https://t.me/+a5WVlNIKE7djNjk0";

export const nav = [
  { href: "/", label: "Inicio" },
  { href: "/favoritos", label: "Favoritos" },
  { href: "/chollos", label: "Chollos" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
] as const;

/**
 * Datos para compartir una página. Next.js no combina `openGraph` con el de la página
 * superior, sino que lo sustituye: por eso se repiten aquí el nombre, el idioma y la imagen.
 */
export const openGraph = (page: { title: string; description?: string; path: string; /** La página tiene su propio opengraph-image.tsx. */ ownImage?: boolean; /** Otra imagen de 1200 × 630, con su descripción. */ image?: { url: string; alt: string } }) => ({
  type: "website" as const,
  locale: site.locale,
  siteName: site.name,
  title: `${page.title} · ${site.name}`,
  ...(page.description && { description: page.description }),
  url: page.path,
  ...(!page.ownImage && { images: [{ ...(page.image ?? { url: "/opengraph-image.png", alt: "Chollista: favoritos y chollos de Amazon España" }), width: 1200, height: 630 }] }),
});

/** Dirección de la ficha de un producto. */
export const productPath = (product: { slug: string }) => `/producto/${product.slug}`;

/** Dirección de un resultado del buscador que no es un producto: una guía o una página propia. */
export const readingPath = (item: { slug: string; path?: string }) => item.path ?? `/guias/${item.slug}`;

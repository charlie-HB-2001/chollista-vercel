import type { DealEntry, FavoriteEntry } from "./repository";
import type { DealPricing, PublicProduct } from "./types";

/** Oferta publicada de un producto que también está en Favoritos. */
export interface FavoriteOffer {
  title: string;
  /** Cuándo se comprobó su precio en Amazon. */
  verifiedAt: string;
}

export type FavoriteWithOffer = FavoriteEntry & { offer?: FavoriteOffer };

/** Lo que necesita una tarjeta o una fila, venga de Chollos o de Favoritos. */
export interface ProductListing {
  id: string;
  kind: "deal" | "favorite";
  title: string;
  text: string;
  categoryName: string;
  product: PublicProduct;
  /** En Favoritos, null si Amazon no ha dado el precio. */
  pricing: DealPricing | null;
  /** Solo en Chollos. */
  publishedAt: string | null;
  /** Solo en Favoritos. */
  offer: FavoriteOffer | null;
}

export function dealListing(d: DealEntry): ProductListing {
  return { id: d.id, kind: "deal", title: d.headline, text: d.summary, categoryName: d.category.name, product: d.product, pricing: d.pricing, publishedAt: d.publishedAt, offer: null };
}

export function favoriteListing(f: FavoriteWithOffer): ProductListing {
  return { id: f.id, kind: "favorite", title: f.product.name, text: f.product.description, categoryName: f.category.name, product: f.product, pricing: f.pricing, publishedAt: null, offer: f.offer ?? null };
}

/**
 * Señala los favoritos que además tienen un chollo publicado con el precio
 * comprobado en Amazon. `deals` llega ya sin caducados ni retirados, y la tarjeta
 * vuelve a comprobar que el dato tiene menos de 24 horas.
 */
export function withOffers(favorites: FavoriteEntry[], deals: DealEntry[]): FavoriteWithOffer[] {
  const offers = new Map<string, FavoriteOffer>();
  for (const d of deals) {
    if (d.pricing.verifiedAt && !offers.has(d.productId)) offers.set(d.productId, { title: d.headline, verifiedAt: d.pricing.verifiedAt });
  }
  return favorites.map((f) => ({ ...f, offer: offers.get(f.productId) }));
}

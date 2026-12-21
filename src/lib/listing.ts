import type { DealEntry, FavoriteEntry } from "./repository";
import type { DealPricing, PublicProduct } from "./types";

/** Lo que necesita una tarjeta o una fila, venga de Chollos o de Favoritos. */
export interface ProductListing {
  id: string;
  kind: "deal" | "favorite";
  title: string;
  text: string;
  categoryName: string;
  product: PublicProduct;
  /** Solo en Chollos. */
  pricing: DealPricing | null;
  publishedAt: string | null;
}

export function dealListing(d: DealEntry): ProductListing {
  return { id: d.id, kind: "deal", title: d.headline, text: d.summary, categoryName: d.category.name, product: d.product, pricing: d.pricing, publishedAt: d.publishedAt };
}

export function favoriteListing(f: FavoriteEntry): ProductListing {
  return { id: f.id, kind: "favorite", title: f.product.name, text: f.product.description, categoryName: f.category.name, product: f.product, pricing: null, publishedAt: null };
}

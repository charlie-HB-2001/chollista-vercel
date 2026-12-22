import { groupOf } from "@/data/category-groups";
import { deals as dealData } from "@/data/deals";
import { categoryById } from "@/data/categories";
import { favorites as favoriteData } from "@/data/favorites";
import { products } from "@/data/products";
import { getAmazonItems } from "./amazon-api";
import { getDeals, getFavorites, toPublicProduct, type DealEntry, type FavoriteEntry } from "./repository";
import type { Category, DealPricing, DealStatus, PublicProduct } from "./types";
import { applyAmazonLink, currentPrice } from "./verification";

/** Estados de un chollo que se ha llegado a publicar. */
const wasPublished: DealStatus[] = ["published", "expired", "unavailable"];

/**
 * Productos con ficha propia: los activos que están en Favoritos o que han sido
 * chollo. Así, la dirección sigue funcionando cuando la oferta caduca.
 */
const listed = products.filter(
  (p) =>
    p.status === "active" &&
    (favoriteData.some((f) => f.productId === p.id && f.status === "published") || dealData.some((d) => d.productId === p.id && wasPublished.includes(d.status))),
);

export const productSlugs = listed.map((p) => p.slug);

export interface ProductDetail {
  product: PublicProduct;
  category: Category;
  /** El del chollo publicado o, si no lo hay, el actual de Amazon. */
  pricing: DealPricing | null;
  favorite: FavoriteEntry | null;
  deal: DealEntry | null;
  related: FavoriteEntry[];
}

/**
 * Favoritos de la misma categoría, primero los de la misma marca y después los que
 * comparten más palabras clave. Sin relación de categoría no se propone nada.
 */
export function relatedFavorites(product: PublicProduct, favorites: FavoriteEntry[], limit = 3): FavoriteEntry[] {
  const group = groupOf(product.categoryId);
  if (!group) return [];
  const keywords = new Set(product.keywords);
  const score = (f: FavoriteEntry) =>
    (product.brand && f.product.brand === product.brand ? 100 : 0) + (f.product.categoryId === product.categoryId ? 10 : 0) + f.product.keywords.filter((k) => keywords.has(k)).length;
  return favorites
    .filter((f) => f.productId !== product.id && groupOf(f.product.categoryId) === group)
    .sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder)
    .slice(0, limit);
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  const source = listed.find((p) => p.slug === slug);
  if (!source) return null;
  const [items, favorites, deals] = await Promise.all([getAmazonItems(), getFavorites(), getDeals()]);
  const item = items[source.asin ?? ""];
  const product = applyAmazonLink(toPublicProduct(source), item);
  const deal = deals.find((d) => d.productId === source.id) ?? null;
  return {
    product,
    category: categoryById[source.categoryId],
    pricing: deal?.pricing ?? currentPrice(item),
    favorite: favorites.find((f) => f.productId === source.id) ?? null,
    deal,
    related: relatedFavorites(product, favorites),
  };
}

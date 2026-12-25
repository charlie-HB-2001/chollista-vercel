import { groupOf } from "@/data/category-groups";
import { getAmazonItems } from "./amazon-api";
import { getCatalog } from "./catalog/public";
import { dealListing, favoriteListing, type ProductListing } from "./listing";
import { getDeals, getFavorites, type DealEntry, type FavoriteEntry } from "./repository";
import type { Category, DealPricing, PublicProduct } from "./types";
import { applyAmazonLink, currentPrice } from "./verification";

export async function productSlugs(): Promise<string[]> {
  return (await getCatalog()).products.map((p) => p.slug);
}

/** Productos pedidos en el grupo de Telegram, los últimos primero. */
export async function getCommunityListings(): Promise<ProductListing[]> {
  const [{ community }, listings] = await Promise.all([getCatalog(), getAllListings()]);
  const byProduct = new Map(listings.map((l) => [l.product.id, l]));
  return community.flatMap(({ productId }) => byProduct.get(productId) ?? []);
}

/** Todos los productos con ficha: como chollo si lo son ahora, si no como favorito, y si no como ficha suelta. */
export async function getAllListings(): Promise<ProductListing[]> {
  const [{ products, categories }, deals, favorites] = await Promise.all([getCatalog(), getDeals(), getFavorites()]);
  return products.map((product) => {
    const deal = deals.find((d) => d.productId === product.id);
    if (deal) return dealListing(deal);
    const favorite = favorites.find((f) => f.productId === product.id);
    if (favorite) return favoriteListing(favorite);
    const categoryName = categories.find((c) => c.id === product.categoryId)?.name ?? "";
    return { id: product.id, kind: "favorite", title: product.name, text: product.description, categoryName, product, pricing: null, publishedAt: null, offer: null, inFavorites: false };
  });
}

export interface ProductDetail {
  product: PublicProduct;
  category: Category;
  /** El del chollo publicado o, si no lo hay, el actual de Amazon. */
  pricing: DealPricing | null;
  favorite: FavoriteEntry | null;
  deal: DealEntry | null;
  /** Cuándo se pidió en el grupo de Telegram; null si no viene de ahí. */
  communityAt: string | null;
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
  const { products, categories, community } = await getCatalog();
  const source = products.find((p) => p.slug === slug);
  if (!source) return null;
  const [items, favorites, deals] = await Promise.all([getAmazonItems(products), getFavorites(), getDeals()]);
  const item = items[source.asin ?? ""];
  const product = applyAmazonLink(source, item);
  const deal = deals.find((d) => d.productId === source.id) ?? null;
  return {
    product,
    category: categories.find((c) => c.id === source.categoryId)!,
    pricing: deal?.pricing ?? currentPrice(item),
    favorite: favorites.find((f) => f.productId === source.id) ?? null,
    deal,
    communityAt: community.find((c) => c.productId === source.id)?.publishedAt ?? null,
    related: relatedFavorites(product, favorites),
  };
}

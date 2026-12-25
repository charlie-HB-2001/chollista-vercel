import { groupOf } from "@/data/category-groups";
import { getAmazonItems } from "./amazon-prices";
import { getCatalog } from "./catalog/public";
import { normalize } from "./format";
import { dealListing, favoriteListing, type ProductListing } from "./listing";
import { getDeals, getFavorites, type DealEntry, type FavoriteEntry } from "./repository";
import type { Category, DealPricing, PublicProduct } from "./types";
import { applyAmazonLink, currentPrice } from "./verification";

/**
 * Fichas que se preparan al compilar. Las de Telegram pueden ser miles y alargarían cada
 * publicación: se generan en su primera visita y quedan guardadas igual que las demás.
 */
export async function productSlugs(): Promise<string[]> {
  const { products, favorites } = await getCatalog();
  const automatic = new Set(favorites.filter((f) => f.origin).map((f) => f.productId));
  return products.filter((p) => !automatic.has(p.id)).map((p) => p.slug);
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
  related: FavoriteEntry[];
}

const nameWords = (name: string) => [...new Set(normalize(name).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3))];

/**
 * Favoritos de la misma categoría, primero los de la misma marca y después los que más se
 * parecen en nombre y palabras clave. Un producto de «Otros» se compara con toda la lista:
 * quien llega a su ficha desde Telegram también tiene por dónde seguir.
 */
export function relatedFavorites(product: PublicProduct, favorites: FavoriteEntry[], limit = 3): FavoriteEntry[] {
  const group = groupOf(product.categoryId);
  const keywords = new Set(product.keywords);
  const name = new Set(nameWords(product.name));
  const score = (f: FavoriteEntry) =>
    (product.brand && f.product.brand === product.brand ? 100 : 0) + (f.product.categoryId === product.categoryId ? 10 : 0) + f.product.keywords.filter((k) => keywords.has(k)).length + 3 * nameWords(f.product.name).filter((w) => name.has(w)).length;
  return favorites
    .filter((f) => f.productId !== product.id && (!group || groupOf(f.product.categoryId) === group))
    .sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder)
    .slice(0, limit);
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  const { products, categories } = await getCatalog();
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
    related: relatedFavorites(product, favorites),
  };
}

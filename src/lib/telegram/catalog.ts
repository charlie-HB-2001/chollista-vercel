/** Lo que se puede consultar desde Telegram: lo mismo que enseña la web. */
import { getDeals, getFavorites } from "../repository";
import { byRelevance, createSearch } from "../search";
import { dealSearchText, favoriteSearchText } from "../search-index";

export interface BotProduct {
  productId: string;
  asin: string | null;
  slug: string;
  title: string;
  searchText: string;
  publishedAt: string;
  /** Desde cuándo está en Chollos; null si solo está en Favoritos. */
  dealSince: string | null;
}

/** Un producto que está en Chollos y en Favoritos sale una vez. */
export async function botCatalog(): Promise<BotProduct[]> {
  const [favorites, deals] = await Promise.all([getFavorites(), getDeals()]);
  const all = [
    ...favorites.map((f) => ({ ...f, searchText: favoriteSearchText(f), dealSince: null })),
    ...deals.map((d) => ({ ...d, searchText: dealSearchText(d), dealSince: d.publishedAt })),
  ];
  const byId = new Map<string, BotProduct>();
  for (const { productId, product, searchText, publishedAt, dealSince } of all) {
    const seen = byId.get(productId);
    byId.set(productId, {
      productId,
      asin: product.asin,
      slug: product.slug,
      title: product.name,
      searchText: seen ? `${seen.searchText} ${searchText}` : searchText,
      publishedAt: seen && seen.publishedAt > publishedAt ? seen.publishedAt : publishedAt,
      // Los chollos llegan del más nuevo al más antiguo: si un producto tiene dos, vale el primero.
      dealSince: seen?.dealSince ?? dealSince,
    });
  }
  return [...byId.values()];
}

export function searchProducts(items: BotProduct[], query: string): { found: BotProduct[]; approximate: boolean } {
  const search = createSearch(query, items.map((i) => i.searchText));
  return { found: byRelevance(items.filter((i) => search.matches(i.searchText)), search), approximate: search.approximate };
}

export const activeDeals = (items: BotProduct[]): BotProduct[] => items.filter((i) => i.dealSince !== null).sort((a, b) => Date.parse(b.dealSince!) - Date.parse(a.dealSince!));

export const latestProducts = (items: BotProduct[]): BotProduct[] => [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

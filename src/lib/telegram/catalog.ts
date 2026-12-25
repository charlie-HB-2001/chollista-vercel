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
}

/** Un producto que está en Chollos y en Favoritos sale una vez. */
export async function botCatalog(): Promise<BotProduct[]> {
  const [favorites, deals] = await Promise.all([getFavorites(), getDeals()]);
  const all = [
    ...favorites.map((f) => ({ ...f, searchText: favoriteSearchText(f) })),
    ...deals.map((d) => ({ ...d, searchText: dealSearchText(d) })),
  ];
  const byId = new Map<string, BotProduct>();
  for (const { productId, product, searchText, publishedAt } of all) {
    const seen = byId.get(productId);
    byId.set(productId, {
      productId,
      asin: product.asin,
      slug: product.slug,
      title: product.name,
      searchText: seen ? `${seen.searchText} ${searchText}` : searchText,
      publishedAt: seen && seen.publishedAt > publishedAt ? seen.publishedAt : publishedAt,
    });
  }
  return [...byId.values()];
}

export function searchProducts(items: BotProduct[], query: string): { found: BotProduct[]; approximate: boolean } {
  const search = createSearch(query, items.map((i) => i.searchText));
  return { found: byRelevance(items.filter((i) => search.matches(i.searchText)), search), approximate: search.approximate };
}

export const latestProducts = (items: BotProduct[]): BotProduct[] => [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

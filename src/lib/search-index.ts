import { groupById, groupOf } from "@/data/category-groups";
import { buildSearchText } from "./deal-filters";
import { getDeals, getFavorites, type DealEntry, type FavoriteEntry } from "./repository";

export interface SearchItem {
  id: string;
  productId: string;
  slug: string;
  kind: "deal" | "favorite";
  title: string;
  brand: string | null;
  category: string;
  categoryId: string;
  price: number | null;
  /** false si el precio no se ha comprobado nunca en Amazon. */
  priceChecked: boolean;
  searchText: string;
}

/** Solo campos públicos. Incluye el nombre del grupo para que «hogar» encuentre también los básicos de casa. */
export function dealSearchText(d: DealEntry) {
  const group = groupOf(d.categoryId);
  return buildSearchText([d.headline, d.product.name, d.product.brand, d.product.description, d.summary, ...d.highlights, ...(d.product.keywords ?? []), d.category.name, group && groupById[group].name]);
}

export function favoriteSearchText(f: FavoriteEntry) {
  const group = groupOf(f.categoryId);
  // El texto de los que llegan de Telegram es el mismo en todos: buscar «grupo» o «precio» los traería todos.
  return buildSearchText([f.product.name, f.product.brand, f.origin ? null : f.product.description, ...(f.product.keywords ?? []), f.category.name, group && groupById[group].name]);
}

/** Índice ligero para el buscador global de la barra superior. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  const [deals, favorites] = await Promise.all([getDeals(), getFavorites()]);
  return [
    ...deals.map((d) => ({
      id: d.id,
      productId: d.productId,
      slug: d.product.slug,
      kind: "deal" as const,
      title: d.headline,
      brand: d.product.brand,
      category: d.category.name,
      categoryId: d.categoryId,
      price: d.pricing.price,
      priceChecked: d.pricing.verifiedAt !== null,
      searchText: dealSearchText(d),
    })),
    ...favorites.map((f) => ({
      id: f.id,
      productId: f.productId,
      slug: f.product.slug,
      kind: "favorite" as const,
      title: f.product.name,
      brand: f.product.brand,
      category: f.category.name,
      categoryId: f.categoryId,
      price: null,
      priceChecked: false,
      searchText: favoriteSearchText(f),
    })),
  ];
}

export function withDealFilterFields<T extends DealEntry>(d: T) {
  return { ...d, groupId: groupOf(d.categoryId), searchText: dealSearchText(d) };
}

export function withFavoriteFilterFields<T extends FavoriteEntry>(f: T) {
  return { ...f, groupId: groupOf(f.categoryId), searchText: favoriteSearchText(f) };
}

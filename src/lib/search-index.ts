import { groupById, groupOf } from "@/data/category-groups";
import { buildSearchText } from "./deal-filters";
import { getCommunityListings } from "./product-detail";
import { getDeals, getFavorites, type DealEntry, type FavoriteEntry } from "./repository";

export interface SearchItem {
  id: string;
  productId: string;
  slug: string;
  kind: "deal" | "favorite" | "community";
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
  return buildSearchText([f.product.name, f.product.brand, f.product.description, ...(f.product.keywords ?? []), f.category.name, group && groupById[group].name]);
}

/** Índice ligero para el buscador global de la barra superior. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  const [deals, favorites, community] = await Promise.all([getDeals(), getFavorites(), getCommunityListings()]);
  const shown = new Set([...deals, ...favorites].map((e) => e.productId));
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
    ...community
      .filter((c) => !shown.has(c.product.id))
      .map((c) => ({
        id: c.id,
        productId: c.product.id,
        slug: c.product.slug,
        kind: "community" as const,
        title: c.title,
        brand: c.product.brand,
        category: c.categoryName,
        categoryId: c.product.categoryId,
        price: null,
        priceChecked: false,
        searchText: buildSearchText([c.title, c.product.brand, ...c.product.keywords, c.categoryName]),
      })),
  ];
}

export function withDealFilterFields<T extends DealEntry>(d: T) {
  return { ...d, groupId: groupOf(d.categoryId), searchText: dealSearchText(d) };
}

export function withFavoriteFilterFields<T extends FavoriteEntry>(f: T) {
  return { ...f, groupId: groupOf(f.categoryId), searchText: favoriteSearchText(f) };
}

import type { GroupId } from "@/data/category-groups";
import { groupFromParams, matchesQuery } from "./deal-filters";

export type FavoriteSortKey = "recommended" | "name" | "recent";

export interface FavoriteFilterState {
  query: string;
  group: GroupId | "all";
  sort: FavoriteSortKey;
}

export const defaultFavoriteFilters: FavoriteFilterState = { query: "", group: "all", sort: "recommended" };

const sortOptions: { value: FavoriteSortKey; label: string }[] = [
  { value: "recommended", label: "Recomendados" },
  { value: "name", label: "Nombre (A-Z)" },
  { value: "recent", label: "Incorporación reciente" },
];

/** Forma mínima que necesita el filtro (desacoplada del modelo completo). */
export interface FilterableFavorite {
  groupId: GroupId | null;
  searchText: string;
  sortOrder: number;
  publishedAt: string;
  product: { name: string };
}

/** «Incorporación reciente» solo se ofrece si los productos se añadieron en fechas distintas. */
export function availableFavoriteSorts(items: Pick<FilterableFavorite, "publishedAt">[]) {
  const hasDates = new Set(items.map((i) => Date.parse(i.publishedAt))).size > 1;
  return sortOptions.filter((o) => o.value !== "recent" || hasDates);
}

export function filterFavorites<T extends FilterableFavorite>(items: T[], f: FavoriteFilterState): T[] {
  const byOrder = (a: T, b: T) => a.sortOrder - b.sortOrder;
  const sorters: Record<FavoriteSortKey, (a: T, b: T) => number> = {
    recommended: byOrder,
    name: (a, b) => a.product.name.localeCompare(b.product.name, "es", { sensitivity: "base", numeric: true }) || byOrder(a, b),
    recent: (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || byOrder(a, b),
  };
  return items.filter((i) => (f.group === "all" || i.groupId === f.group) && matchesQuery(i.searchText, f.query)).sort(sorters[f.sort]);
}

/** Filtros a partir de la dirección. Los valores desconocidos se ignoran. */
export function favoriteFiltersFromParams(params: URLSearchParams): FavoriteFilterState {
  return {
    query: params.get("q") ?? "",
    group: groupFromParams(params),
    sort: sortOptions.find((o) => o.value === params.get("orden"))?.value ?? "recommended",
  };
}

/** Escribe los filtros en la dirección actual. Conserva los demás parámetros y omite los valores por defecto. */
export function favoriteFiltersToParams(f: FavoriteFilterState, current: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const params = new URLSearchParams(current);
  const put = (name: string, value: string, isDefault: boolean) => (isDefault ? params.delete(name) : params.set(name, value));
  put("q", f.query.trim(), f.query.trim() === "");
  put("categoria", f.group, f.group === "all");
  put("orden", f.sort, f.sort === "recommended");
  return params;
}

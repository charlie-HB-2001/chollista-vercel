import type { GroupId } from "@/data/category-groups";
import { normalize } from "./format";

export type SortKey = "recent" | "discount" | "price-asc" | "price-desc";
export type DiscountKey = "all" | "20" | "30" | "50";
export type PriceKey = "all" | "lt20" | "20-50" | "gt50";
export type ViewMode = "grid" | "list";

export interface DealFilterState {
  query: string;
  group: GroupId | "all";
  sort: SortKey;
  discount: DiscountKey;
  price: PriceKey;
}

export const defaultFilters: DealFilterState = { query: "", group: "all", sort: "recent", discount: "all", price: "all" };

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Más recientes" },
  { value: "discount", label: "Mayor descuento" },
  { value: "price-asc", label: "Menor precio" },
  { value: "price-desc", label: "Mayor precio" },
];

export const discountOptions: { value: DiscountKey; label: string }[] = [
  { value: "all", label: "Cualquier descuento" },
  { value: "20", label: "Más del 20 %" },
  { value: "30", label: "Más del 30 %" },
  { value: "50", label: "Más del 50 %" },
];

export const priceOptions: { value: PriceKey; label: string }[] = [
  { value: "all", label: "Cualquier precio" },
  { value: "lt20", label: "Menos de 20 €" },
  { value: "20-50", label: "De 20 a 50 €" },
  { value: "gt50", label: "Más de 50 €" },
];

/** Forma mínima que necesita el filtro (desacoplada del modelo completo). */
export interface FilterableDeal {
  groupId: GroupId | null;
  publishedAt: string;
  searchText: string;
  price: number | null;
  discountPercent: number | null;
}

export function buildSearchText(parts: (string | null | undefined)[]): string {
  return normalize(parts.filter(Boolean).join(" "));
}

export function matchesQuery(searchText: string, query: string): boolean {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return terms.every((t) => searchText.includes(t));
}

function inPriceRange(price: number | null, key: PriceKey): boolean {
  if (key === "all") return true;
  if (price === null) return false;
  if (key === "lt20") return price < 20;
  if (key === "20-50") return price >= 20 && price <= 50;
  return price > 50;
}

export function filterDeals<T extends FilterableDeal>(items: T[], f: DealFilterState): T[] {
  const minDiscount = f.discount === "all" ? null : Number(f.discount);

  const out = items.filter((d) => {
    if (f.group !== "all" && d.groupId !== f.group) return false;
    if (minDiscount !== null && (d.discountPercent ?? -1) <= minDiscount) return false;
    if (!inPriceRange(d.price, f.price)) return false;
    return matchesQuery(d.searchText, f.query);
  });

  // Los elementos sin dato van siempre al final.
  const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) => {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return (a - b) * dir;
  };

  const byRecent = (a: T, b: T) => b.publishedAt.localeCompare(a.publishedAt);
  const sorters: Record<SortKey, (a: T, b: T) => number> = {
    recent: byRecent,
    discount: (a, b) => nullsLast(a.discountPercent, b.discountPercent, -1) || byRecent(a, b),
    "price-asc": (a, b) => nullsLast(a.price, b.price, 1) || byRecent(a, b),
    "price-desc": (a, b) => nullsLast(a.price, b.price, -1) || byRecent(a, b),
  };
  return [...out].sort(sorters[f.sort]);
}

/** Catálogo de Favoritos: búsqueda + grupo, conservando el orden editorial. */
export interface FilterableFavorite {
  groupId: GroupId | null;
  searchText: string;
}

export function filterFavorites<T extends FilterableFavorite>(items: T[], f: { query: string; group: GroupId | "all" }): T[] {
  return items.filter((i) => (f.group === "all" || i.groupId === f.group) && matchesQuery(i.searchText, f.query));
}

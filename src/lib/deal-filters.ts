import { groupById, inGroup, UNGROUPED, type GroupChoice, type GroupId } from "@/data/category-groups";
import { normalize } from "./format";
import { createSearch } from "./search";
import type { DealPricing } from "./types";
import { priceStatus, type PriceStatus } from "./verification";

export type SortKey = "recent" | "discount" | "price-asc" | "price-desc";
export type DiscountKey = "all" | "20" | "30" | "50";
export type PriceKey = "all" | "lt20" | "20-50" | "gt50";
export type StatusKey = "all" | PriceStatus;
export type ViewMode = "grid" | "list";

export interface DealFilterState {
  query: string;
  group: GroupChoice;
  sort: SortKey;
  discount: DiscountKey;
  price: PriceKey;
  status: StatusKey;
}

export const defaultFilters: DealFilterState = { query: "", group: "all", sort: "recent", discount: "all", price: "all", status: "all" };

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Más recientes" },
  { value: "discount", label: "Mayor descuento" },
  { value: "price-asc", label: "Menor precio" },
  { value: "price-desc", label: "Mayor precio" },
];

export const discountOptions: { value: DiscountKey; label: string }[] = [
  { value: "all", label: "Cualquier descuento" },
  { value: "20", label: "20 % o más" },
  { value: "30", label: "30 % o más" },
  { value: "50", label: "50 % o más" },
];

export const priceOptions: { value: PriceKey; label: string }[] = [
  { value: "all", label: "Cualquier precio" },
  { value: "lt20", label: "Menos de 20 €" },
  { value: "20-50", label: "De 20 a 50 €" },
  { value: "gt50", label: "Más de 50 €" },
];

export const statusOptions: { value: StatusKey; label: string }[] = [
  { value: "all", label: "Cualquier estado" },
  { value: "verified", label: "Precio verificado" },
  { value: "stale", label: "Pendiente de actualizar" },
  { value: "unverified", label: "Sin verificar" },
];

/** Forma mínima que necesita el filtro (desacoplada del modelo completo). */
export interface FilterableDeal {
  groupId: GroupId | null;
  publishedAt: string;
  searchText: string;
  /** null si no hay un precio verificado y vigente. */
  price: number | null;
  /** null si no hay un descuento verificado y vigente. */
  discountPercent: number | null;
  priceState: PriceStatus;
}

export function buildSearchText(parts: (string | null | undefined)[]): string {
  return normalize(parts.filter(Boolean).join(" "));
}

function inPriceRange(price: number | null, key: PriceKey): boolean {
  if (key === "all") return true;
  if (price === null) return false;
  if (key === "lt20") return price < 20;
  if (key === "20-50") return price >= 20 && price <= 50;
  return price > 50;
}

export function filterDeals<T extends FilterableDeal>(items: T[], f: DealFilterState): T[] {
  // Se busca en todos los chollos: elegir una categoría no cambia qué se da por parecido.
  const search = createSearch(f.query, items.map((d) => d.searchText));
  const minDiscount = f.discount === "all" ? null : Number(f.discount);

  const out = items.filter((d) => {
    if (!inGroup(d.groupId, f.group)) return false;
    if (minDiscount !== null && (d.discountPercent ?? -1) < minDiscount) return false;
    if (!inPriceRange(d.price, f.price)) return false;
    if (f.status !== "all" && d.priceState !== f.status) return false;
    return search.matches(d.searchText);
  });

  // Los elementos sin dato van siempre al final.
  const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) => {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return (a - b) * dir;
  };

  const byRecent = (a: T, b: T) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  const sorters: Record<SortKey, (a: T, b: T) => number> = {
    recent: byRecent,
    discount: (a, b) => nullsLast(a.discountPercent, b.discountPercent, -1) || byRecent(a, b),
    "price-asc": (a, b) => nullsLast(a.price, b.price, 1) || byRecent(a, b),
    "price-desc": (a, b) => nullsLast(a.price, b.price, -1) || byRecent(a, b),
  };
  return [...out].sort(sorters[f.sort]);
}

/** Estado del chollo y los datos con los que se puede filtrar: solo precios comprobados hace menos de 24 horas. */
export function verifiedFields(pricing: DealPricing, now: number | null): Pick<FilterableDeal, "price" | "discountPercent" | "priceState"> {
  const priceState = priceStatus(pricing, now);
  return priceState === "verified" ? { price: pricing.price, discountPercent: pricing.discountPercent, priceState } : { price: null, discountPercent: null, priceState };
}

export interface FilterAvailability {
  price: boolean;
  discount: boolean;
  /** Hay chollos en estados distintos: si todos están igual, elegir uno no filtra nada. */
  status: boolean;
}

export function filterAvailability(items: FilterableDeal[]): FilterAvailability {
  return { price: items.some((d) => d.price !== null), discount: items.some((d) => d.discountPercent !== null), status: new Set(items.map((d) => d.priceState)).size > 1 };
}

export function availableSorts(can: FilterAvailability) {
  return sortOptions.filter((o) => o.value === "recent" || (o.value === "discount" ? can.discount : can.price));
}

/** Anula los filtros y el orden que ahora no tienen datos detrás (p. ej. los de un enlace antiguo). */
export function applicableFilters(f: DealFilterState, can: FilterAvailability): DealFilterState {
  return {
    ...f,
    price: can.price ? f.price : "all",
    discount: can.discount ? f.discount : "all",
    status: can.status ? f.status : "all",
    sort: availableSorts(can).some((o) => o.value === f.sort) ? f.sort : "recent",
  };
}

const oneOf = <T extends string>(options: { value: T }[], value: string | null, fallback: T): T => options.find((o) => o.value === value)?.value ?? fallback;

export function groupFromParams(params: URLSearchParams): GroupChoice {
  const group = params.get("categoria");
  if (group === UNGROUPED) return group;
  return group && Object.hasOwn(groupById, group) ? (group as GroupId) : "all";
}

/** Filtros a partir de la dirección. Los valores desconocidos se ignoran. */
export function filtersFromParams(params: URLSearchParams): DealFilterState {
  return {
    query: params.get("q") ?? "",
    group: groupFromParams(params),
    sort: oneOf(sortOptions, params.get("orden"), "recent"),
    discount: oneOf(discountOptions, params.get("descuento"), "all"),
    price: oneOf(priceOptions, params.get("precio"), "all"),
    status: oneOf(statusOptions, params.get("estado"), "all"),
  };
}

/** Escribe los filtros en la dirección actual. Conserva los demás parámetros y omite los valores por defecto. */
export function filtersToParams(f: DealFilterState, current: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const params = new URLSearchParams(current);
  const put = (name: string, value: string, isDefault: boolean) => (isDefault ? params.delete(name) : params.set(name, value));
  put("q", f.query.trim(), f.query.trim() === "");
  put("categoria", f.group, f.group === "all");
  put("orden", f.sort, f.sort === "recent");
  put("precio", f.price, f.price === "all");
  put("descuento", f.discount, f.discount === "all");
  put("estado", f.status, f.status === "all");
  return params;
}

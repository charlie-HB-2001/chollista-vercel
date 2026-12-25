/**
 * Verificación automática.
 *
 * Los datos originales (src/data) no se modifican. Al leerlos, repository.ts les
 * aplica lo que responde Amazon en ese momento (ver amazon-prices.ts).
 */
import { normalize } from "./format";
import type { DealPublication, DealPricing, Product } from "./types";

/** Lo que Amazon responde sobre un producto en una consulta. */
export interface AmazonItem {
  title: string | null;
  /** Precio en euros de la oferta destacada, nueva y disponible; null si no la hay. */
  price: number | null;
  /** Precio anterior que declara Amazon, si lo declara. */
  previousPrice: number | null;
  /** false solo si Amazon indica que no está disponible. */
  available: boolean;
  checkedAt: string; // ISO 8601
}

/** Un precio consultado se considera vigente durante este tiempo. */
export const PRICE_FRESH_MS = 24 * 60 * 60 * 1000;

export type PriceStatus = "verified" | "stale" | "unverified";

/**
 * - unverified: solo existe el dato de la publicación original.
 * - verified: consultado en Amazon hace menos de 24 horas.
 * - stale: consultado hace más (o sin hora actual disponible).
 */
export function priceStatus(pricing: Pick<DealPricing, "verifiedAt">, now: number | null): PriceStatus {
  if (!pricing.verifiedAt) return "unverified";
  if (now === null) return "stale";
  return now - Date.parse(pricing.verifiedAt) < PRICE_FRESH_MS ? "verified" : "stale";
}

/** Descuento calculado a partir de los dos precios; null si no hay rebaja. */
export function discountPercent(price: number, previousPrice: number | null): number | null {
  if (previousPrice === null || previousPrice <= price) return null;
  return Math.round((1 - price / previousPrice) * 100);
}

/** Precio actual de Amazon, sin precio anterior ni descuento; null si no se conoce. */
export function currentPrice(item: AmazonItem | undefined): DealPricing | null {
  if (!item?.available || item.price === null) return null;
  return { currency: "EUR", price: item.price, previousPrice: null, discountPercent: null, source: "amazon_api", observedAt: item.checkedAt, verifiedAt: item.checkedAt };
}

/** Sustituye el precio original por el de Amazon, o retira el chollo si no está disponible. */
export function applyAmazonPrice(deal: DealPublication, item: AmazonItem | undefined): DealPublication {
  if (!item || deal.status !== "published") return deal;
  if (!item.available) return { ...deal, status: "unavailable" };
  if (item.price === null) return deal;
  const discount = discountPercent(item.price, item.previousPrice);
  return {
    ...deal,
    pricing: {
      currency: "EUR",
      price: item.price,
      previousPrice: discount === null ? null : item.previousPrice,
      discountPercent: discount,
      source: "amazon_api",
      observedAt: item.checkedAt,
      verifiedAt: item.checkedAt,
    },
  };
}

/**
 * Con enlaces de afiliado, Amazon solo permite mostrar precios obtenidos de Amazon.
 * Quita el precio de los chollos que no lo tengan verificado; los datos originales no cambian.
 */
export function hideUnverifiedPrice(deal: DealPublication): DealPublication {
  if (deal.pricing.source === "amazon_api") return deal;
  return { ...deal, pricing: { ...deal.pricing, price: null, previousPrice: null, discountPercent: null } };
}

/** true si el título de Amazon menciona la marca; null si no se puede saber. */
export function titleMatches(product: Pick<Product, "brand">, title: string | null): boolean | null {
  if (!product.brand || !title) return null;
  const words = (s: string) => normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  const inTitle = new Set(words(title));
  return words(product.brand).some((w) => inTitle.has(w));
}

export function applyAmazonLink<T extends Pick<Product, "brand" | "linkStatus">>(product: T, item: AmazonItem | undefined): T {
  return item && titleMatches(product, item.title) ? { ...product, linkStatus: "verified" } : product;
}

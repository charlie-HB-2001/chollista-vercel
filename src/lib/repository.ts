/**
 * Capa de acceso a datos.
 *
 * Hoy lee los archivos de src/data. Para conectar Supabase, sustituye la
 * implementación de estas funciones por consultas (manteniendo las firmas)
 * y el resto de la web seguirá funcionando igual.
 */
import { cacheLife } from "next/cache";
import { categoryById } from "@/data/categories";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { productById } from "@/data/products";
import { getAmazonItems } from "./amazon-api";
import type { Category, DealPublication, FavoritePublication, Product, PublicProduct } from "./types";
import { associateTag } from "./amazon";
import { applyAmazonLink, applyAmazonPrice, hideUnverifiedPrice } from "./verification";

export type FavoriteEntry = FavoritePublication & { featured: boolean; product: PublicProduct; category: Category };
/** Sin la valoración ni la referencia interna, para que no lleguen al navegador. */
export type DealEntry = Omit<DealPublication, "rating" | "sourceReference"> & { product: PublicProduct; category: Category };

/** Quita los campos internos para que no lleguen al navegador. */
function toPublicProduct(p: Product): PublicProduct {
  const { id, slug, name, brand, description, categoryId, subcategory, asin, linkStatus, image, status, keywords } = p;
  return { id, slug, name, brand, description, categoryId, subcategory, asin, linkStatus, image, status, keywords };
}

/** Hora actual para comprobar caducidades, con un retraso máximo de una hora. */
async function cachedNow(): Promise<number> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return Date.now();
}

export function isExpired(deal: Pick<DealPublication, "validUntil">, now: number): boolean {
  return deal.validUntil !== null && Date.parse(deal.validUntil) <= now;
}

export async function getFavorites(): Promise<FavoriteEntry[]> {
  const items = await getAmazonItems();
  return favorites
    .filter((f) => f.status === "published" && productById[f.productId])
    .map((f) => {
      const product = productById[f.productId];
      return { ...f, product: applyAmazonLink(toPublicProduct(product), items[product.asin ?? ""]), category: categoryById[f.categoryId] };
    })
    .filter((f) => f.product.status === "active")
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getFeaturedFavorites(limit = 8): Promise<FavoriteEntry[]> {
  return (await getFavorites()).filter((f) => f.featured).slice(0, limit);
}

/** Chollos publicados, con el precio de Amazon si se ha podido consultar. */
export async function getDeals(): Promise<DealEntry[]> {
  const [items, now] = await Promise.all([getAmazonItems(), cachedNow()]);
  return deals
    .filter((d) => productById[d.productId])
    .map((d) => {
      const product = productById[d.productId];
      const item = items[product.asin ?? ""];
      const priced = applyAmazonPrice(d, item);
      const shown: Partial<DealPublication> & Omit<DealPublication, "rating" | "sourceReference"> = { ...(associateTag() ? hideUnverifiedPrice(priced) : priced) };
      delete shown.rating;
      delete shown.sourceReference;
      return { ...shown, product: applyAmazonLink(toPublicProduct(product), item), category: categoryById[d.categoryId] };
    })
    .filter((d) => d.status === "published" && d.product.status === "active" && !isExpired(d, now))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function getLatestDeals(limit = 3): Promise<DealEntry[]> {
  return (await getDeals()).slice(0, limit);
}

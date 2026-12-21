/**
 * Capa de acceso a datos.
 *
 * Hoy lee los archivos de src/data. Para conectar Supabase, sustituye la
 * implementación de estas funciones por consultas (manteniendo las firmas)
 * y el resto de la web seguirá funcionando igual.
 */
import { categoryById } from "@/data/categories";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { productById } from "@/data/products";
import { getAmazonItems } from "./amazon-api";
import type { Category, DealPublication, FavoritePublication, Product } from "./types";
import { associateTag } from "./amazon";
import { applyAmazonLink, applyAmazonPrice, hideUnverifiedPrice } from "./verification";

export type FavoriteEntry = FavoritePublication & { featured: boolean; product: Product; category: Category };
/** Sin la valoración ni la referencia interna, para que no lleguen al navegador. */
export type DealEntry = Omit<DealPublication, "rating" | "sourceReference"> & { product: Product; category: Category };

export async function getFavorites(): Promise<FavoriteEntry[]> {
  const items = await getAmazonItems();
  return favorites
    .filter((f) => f.status === "published" && productById[f.productId])
    .map((f) => {
      const product = productById[f.productId];
      return { ...f, product: applyAmazonLink(product, items[product.asin ?? ""]), category: categoryById[f.categoryId] };
    })
    .filter((f) => f.product.status !== "rejected" && f.product.status !== "archived")
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getFeaturedFavorites(limit = 8): Promise<FavoriteEntry[]> {
  return (await getFavorites()).filter((f) => f.featured).slice(0, limit);
}

/** Chollos publicados, con el precio de Amazon si se ha podido consultar. */
export async function getDeals(): Promise<DealEntry[]> {
  const items = await getAmazonItems();
  return deals
    .filter((d) => productById[d.productId])
    .map((d) => {
      const product = productById[d.productId];
      const item = items[product.asin ?? ""];
      const priced = applyAmazonPrice(d, item);
      const shown: Partial<DealPublication> & Omit<DealPublication, "rating" | "sourceReference"> = { ...(associateTag() ? hideUnverifiedPrice(priced) : priced) };
      delete shown.rating;
      delete shown.sourceReference;
      return { ...shown, product: applyAmazonLink(product, item), category: categoryById[d.categoryId] };
    })
    .filter((d) => d.status === "published")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getLatestDeals(limit = 3): Promise<DealEntry[]> {
  return (await getDeals()).slice(0, limit);
}

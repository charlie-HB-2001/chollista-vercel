/**
 * Capa de acceso a datos.
 *
 * Hoy lee los archivos de src/data. Para conectar Supabase, sustituye la
 * implementación de estas funciones por consultas (manteniendo las firmas)
 * y el resto de la web seguirá funcionando igual.
 */
import { cacheLife } from "next/cache";
import { categoryById } from "@/data/categories";
import { groupOf } from "@/data/category-groups";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { productById } from "@/data/products";
import { getAmazonItems } from "./amazon-api";
import type { Category, DealPricing, DealPublication, FavoritePublication, Product, PublicProduct } from "./types";
import { associateTag } from "./amazon";
import { applyAmazonLink, applyAmazonPrice, currentPrice, hideUnverifiedPrice, priceStatus } from "./verification";

export type FavoriteEntry = FavoritePublication & {
  featured: boolean;
  product: PublicProduct;
  category: Category;
  /** Precio actual en Amazon, sin precio anterior ni descuento: Favoritos no es un listado de ofertas. */
  pricing: DealPricing | null;
};
/** Sin la valoración ni la referencia interna, para que no lleguen al navegador. */
export type DealEntry = Omit<DealPublication, "rating" | "sourceReference"> & { product: PublicProduct; category: Category };

/** Quita los campos internos para que no lleguen al navegador. */
export function toPublicProduct(p: Product): PublicProduct {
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

/** Catálogo de Favoritos. No depende de los chollos: retirar una oferta no lo cambia. */
export async function getFavorites(): Promise<FavoriteEntry[]> {
  const items = await getAmazonItems();
  return favorites
    .filter((f) => f.status === "published" && productById[f.productId])
    .map((f) => {
      const product = productById[f.productId];
      const item = items[product.asin ?? ""];
      return { ...f, product: applyAmazonLink(toPublicProduct(product), item), category: categoryById[f.categoryId], pricing: currentPrice(item) };
    })
    .filter((f) => f.product.status === "active")
    .sort((a, b) => a.sortOrder - b.sortOrder);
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

/**
 * Contenido de la portada. Los chollos con el precio verificado tienen prioridad;
 * mientras no haya ninguno se enseñan los últimos publicados, sin llamarlos
 * verificados. La selección de Favoritos reparte categorías y no repite productos
 * que ya salgan como chollo.
 */
export async function getHomeSelection(dealLimit = 3, favoriteLimit = 6) {
  const [favorites, deals, now] = await Promise.all([getFavorites(), getDeals(), cachedNow()]);
  const verified = deals.filter((d) => priceStatus(d.pricing, now) === "verified");
  const homeDeals = (verified.length ? verified : deals).slice(0, dealLimit);

  const shown = new Set(homeDeals.map((d) => d.productId));
  const candidates = favorites.filter((f) => f.featured && !shown.has(f.productId));
  const groups = new Set<string | null>();
  const firstOfGroup = candidates.filter((f) => {
    const group = groupOf(f.categoryId);
    return !groups.has(group) && groups.add(group);
  });
  const rest = candidates.filter((f) => !firstOfGroup.includes(f));
  return { favorites, deals, homeDeals, dealsVerified: verified.length > 0, homeFavorites: [...firstOfGroup, ...rest].slice(0, favoriteLimit) };
}

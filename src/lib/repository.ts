/**
 * Capa de acceso a datos.
 *
 * Prepara lo que enseñan las páginas a partir del catálogo, que sale de Supabase
 * o de src/data (ver catalog/public.ts).
 */
import { cacheLife } from "next/cache";
import { groupOf } from "@/data/category-groups";
import type { AmazonItems } from "./amazon-api";
import { getAmazonItems } from "./amazon-prices";
import type { Category, DealPricing, DealPublication, FavoritePublication, PublicProduct } from "./types";
import { supabaseConfig } from "./admin/config";
import { associateTag } from "./amazon";
import { getCatalog, type Catalog } from "./catalog/public";
import { isExpired, isOutdated } from "./ending";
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

const byId = ({ products, categories }: Catalog) => ({
  products: new Map(products.map((p) => [p.id, p])),
  categories: new Map(categories.map((c) => [c.id, c])),
});

const HOUR = 3600;

/**
 * Hora actual para lo que cambia con el calendario. Se renueva cada 15 minutos sin que nadie espere.
 * `expire` es lo que aguanta una página sin visitas antes de que la siguiente persona tenga que
 * esperar a que se prepare entera: con una hora, le tocaba a casi todo el mundo.
 */
export async function cachedNow(): Promise<number> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 24 * HOUR });
  return Date.now();
}

/** Segundos que se puede guardar una página con chollos: hasta que termina el primero, entre una hora y un día. */
export function dealsExpire(ends: (string | null)[], now: number): number {
  const left = ends.flatMap((end) => (end && Date.parse(end) > now ? [Math.ceil((Date.parse(end) - now) / 1000)] : []));
  return Math.min(24 * HOUR, Math.max(HOUR, Math.min(...left)));
}

/** Como `cachedNow`, para las páginas que enseñan chollos: ninguna guarda uno terminado más de una hora. */
async function dealsNow(ends: (string | null)[]): Promise<number> {
  "use cache";
  const now = Date.now();
  cacheLife({ stale: 300, revalidate: 900, expire: dealsExpire(ends, now) });
  return now;
}

/** Catálogo de Favoritos. No depende de los chollos: retirar una oferta no lo cambia. */
export async function getFavorites(): Promise<FavoriteEntry[]> {
  const catalog = await getCatalog();
  const { products, categories } = byId(catalog);
  const items = await getAmazonItems(catalog.products);
  return catalog.favorites
    .filter((f) => f.status === "published" && products.has(f.productId))
    .map((f) => {
      const product = products.get(f.productId)!;
      const item = items[product.asin ?? ""];
      return { ...f, product: applyAmazonLink(product, item), category: categories.get(f.categoryId)!, pricing: currentPrice(item) };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/** Rebaja mínima para que un producto de un canal pase solo a Chollos. */
export const MIN_AUTO_DISCOUNT = 10;

/**
 * Productos de canales que Amazon tiene rebajados ahora mismo. No se guardan como chollo:
 * al acabar la rebaja, o si Amazon no da el precio, salen solos de Chollos y siguen en Favoritos.
 */
export function automaticDeals(catalog: Pick<Catalog, "favorites" | "products" | "deals">, items: AmazonItems, now: number): DealPublication[] {
  const already = new Set(catalog.deals.filter((d) => d.status === "published" && !isExpired(d, now)).map((d) => d.productId));
  return catalog.favorites.flatMap((f) => {
    const product = catalog.products.find((p) => p.id === f.productId);
    if (f.origin !== "channel" || f.status !== "published" || !product || already.has(f.productId)) return [];
    const base: DealPublication = {
      id: `deal-auto-${f.id}`, productId: f.productId, categoryId: f.categoryId, headline: product.name, summary: product.description, highlights: [],
      pricing: { currency: "EUR", price: null, previousPrice: null, discountPercent: null, source: "source_document", observedAt: f.publishedAt, verifiedAt: null },
      rating: null, publishedAt: f.publishedAt, validUntil: null, status: "published",
    };
    const deal = applyAmazonPrice(base, items[product.asin ?? ""]);
    const discounted = deal.status === "published" && (deal.pricing.discountPercent ?? 0) >= MIN_AUTO_DISCOUNT && priceStatus(deal.pricing, now) === "verified";
    return discounted ? [deal] : [];
  });
}

/**
 * Chollos publicados, con el precio de Amazon si se ha podido consultar. Los que llevan una semana
 * sin comprobarse salen solos; los de src/data, no: son de muestra y tienen la fecha fija.
 */
export async function getDeals(): Promise<DealEntry[]> {
  const catalog = await getCatalog();
  const { products, categories } = byId(catalog);
  const ends = catalog.deals.filter((d) => d.status === "published").map((d) => d.validUntil);
  const [items, now] = await Promise.all([getAmazonItems(catalog.products), dealsNow(ends)]);
  return [...catalog.deals, ...automaticDeals(catalog, items, now)]
    .filter((d) => d.status === "published" && products.has(d.productId) && !isExpired(d, now))
    .flatMap((d) => {
      const product = products.get(d.productId)!;
      const item = items[product.asin ?? ""];
      const priced = applyAmazonPrice(d, item);
      if (supabaseConfig && isOutdated(priced, now)) return [];
      const shown: Partial<DealPublication> & Omit<DealPublication, "rating" | "sourceReference"> = { ...(associateTag() ? hideUnverifiedPrice(priced) : priced) };
      delete shown.rating;
      delete shown.sourceReference;
      return [{ ...shown, product: applyAmazonLink(product, item), category: categories.get(d.categoryId)! }];
    })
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
  return { favorites, deals, homeDeals, dealsVerified: verified.length > 0, homeFavorites: [...firstOfGroup, ...rest].slice(0, favoriteLimit), now };
}

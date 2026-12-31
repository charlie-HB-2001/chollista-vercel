/**
 * Catálogo que enseña la web pública.
 *
 * Con Supabase configurado lee lo mismo que se edita en el panel, con la clave
 * pública y sin sesión: la base de datos solo entrega lo publicado. Sin
 * configurar (en local y en las comprobaciones) usa los archivos de src/data.
 *
 * Los precios que se anotan en el panel son internos y no se leen aquí.
 */
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { categories as localCategories } from "@/data/categories";
import { deals as localDeals } from "@/data/deals";
import { favorites as localFavorites } from "@/data/favorites";
import { withNote } from "@/data/product-notes";
import { products as localProducts } from "@/data/products";
import { brandInName } from "@/lib/admin/brands";
import { allRows } from "@/lib/all-rows";
import { supabaseConfig } from "@/lib/admin/config";
import type { Database } from "@/lib/admin/database.types";
import type { Category, CategoryId, DealPublication, DealStatus, FavoritePublication, Product, ProductImage, PublicProduct } from "@/lib/types";

/** El panel la invalida al guardar. */
export const CATALOG_TAG = "catalogo";

export interface Catalog {
  categories: Category[];
  /** Productos con ficha propia: los activos que están en Favoritos o que han sido chollo. */
  products: PublicProduct[];
  favorites: (FavoritePublication & { featured: boolean })[];
  deals: DealPublication[];
}

/** Estados de un chollo que se ha llegado a publicar. */
const wasPublished: DealStatus[] = ["published", "expired", "unavailable"];

/** Quita los campos internos para que no lleguen al navegador. */
function toPublicProduct(p: Product): PublicProduct {
  const { id, slug, name, brand, description, categoryId, subcategory, asin, offer, linkStatus, image, status, keywords } = p;
  return { id, slug, name, brand, description, categoryId, subcategory, asin, ...(offer && { offer }), linkStatus, image, status, keywords };
}

/**
 * Un producto que ha sido chollo conserva su ficha: así, la dirección sigue
 * funcionando cuando la oferta caduca.
 */
const localCatalog: Catalog = {
  categories: localCategories,
  products: localProducts
    .filter(
      (p) =>
        p.status === "active" &&
        (localFavorites.some((f) => f.productId === p.id && f.status === "published") || localDeals.some((d) => d.productId === p.id && wasPublished.includes(d.status))),
    )
    .map(toPublicProduct),
  favorites: localFavorites,
  deals: localDeals,
};

type Tables = Database["public"]["Tables"];
export interface PublicRows {
  categories: Pick<Tables["categories"]["Row"], "id" | "name" | "description" | "sort_order">[];
  products: Pick<
    Tables["products"]["Row"],
    "id" | "app_id" | "slug" | "name" | "brand" | "description" | "category_id" | "subcategory" | "asin" | "store" | "affiliate_url" | "link_status" | "image_url" | "image_alt" | "image_source" | "keywords" | "status"
  >[];
  favorites: Pick<Tables["favorites"]["Row"], "app_id" | "product_id" | "category_id" | "editorial_note" | "featured" | "sort_order" | "status" | "published_at" | "origin">[];
  deals: Pick<Tables["deals"]["Row"], "app_id" | "product_id" | "category_id" | "headline" | "summary" | "highlights" | "status" | "published_at" | "valid_until">[];
}

/** next/image solo admite las fotos de Amazon: con otra dirección fallaría la página entera. */
const imageOf = (p: PublicRows["products"][number]): ProductImage | null =>
  p.image_url?.startsWith("https://m.media-amazon.com/images/") ? { src: p.image_url, alt: p.image_alt ?? p.name, source: p.image_source as ProductImage["source"] } : null;

/** Une las cuatro tablas. Lo que depende de una categoría oculta tampoco se enseña. */
export function catalogFromRows(rows: PublicRows): Catalog {
  const visible = new Set(rows.categories.map((c) => c.id));
  // Lo que publica el bot llega sin marca, y casi siempre está en el nombre. La que se ponga en el panel manda.
  const automatic = new Set(rows.favorites.filter((f) => f.origin === "users" || f.origin === "channel").map((f) => f.product_id));
  // También llega sin descripción: se pone la nuestra, si la tiene, sin pisar la del panel.
  const products = rows.products.filter((p) => visible.has(p.category_id)).map((p) => (automatic.has(p.id) ? withNote(p) : p));
  const appId = new Map(products.map((p) => [p.id, p.app_id]));
  const shown = <T extends { product_id: string; category_id: string; published_at: string | null }>(row: T) => {
    const productId = appId.get(row.product_id);
    return productId && visible.has(row.category_id) && row.published_at ? [{ ...row, productId, categoryId: row.category_id as CategoryId, publishedAt: row.published_at }] : [];
  };
  return {
    categories: rows.categories.map((c) => ({ id: c.id as CategoryId, name: c.name, description: c.description ?? "", sortOrder: c.sort_order })),
    products: products.map((p) => ({
      id: p.app_id,
      slug: p.slug,
      name: p.name,
      brand: p.brand ?? (automatic.has(p.id) ? brandInName(p.name) : null),
      description: p.description,
      categoryId: p.category_id as CategoryId,
      subcategory: p.subcategory,
      asin: p.asin,
      ...(p.store && p.affiliate_url && { offer: { store: p.store, url: p.affiliate_url } }),
      linkStatus: p.link_status,
      image: imageOf(p),
      status: p.status,
      keywords: p.keywords,
    })),
    favorites: rows.favorites.flatMap(shown).map((f) => ({
      id: f.app_id,
      productId: f.productId,
      categoryId: f.categoryId,
      ...(f.editorial_note && { editorialNote: f.editorial_note }),
      sortOrder: f.sort_order,
      publishedAt: f.publishedAt,
      status: f.status,
      featured: f.featured,
      ...((f.origin === "users" || f.origin === "channel") && { origin: f.origin }),
    })),
    deals: rows.deals.flatMap(shown).map((d) => ({
      id: d.app_id,
      productId: d.productId,
      categoryId: d.categoryId,
      headline: d.headline,
      summary: d.summary ?? "",
      highlights: d.highlights,
      pricing: { currency: "EUR", price: null, previousPrice: null, discountPercent: null, source: "source_document", observedAt: d.publishedAt, verifiedAt: null },
      rating: null,
      publishedAt: d.publishedAt,
      validUntil: d.valid_until,
      status: d.status,
    })),
  };
}

async function readRows(url: string, key: string): Promise<PublicRows> {
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // La única copia es la de remoteCatalog: Next.js guardaría además cada respuesta y una compilación podría reutilizarla.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const signal = AbortSignal.timeout(8_000);
  const [categories, products, favorites, deals] = await Promise.all([
    db.from("categories").select("id, name, description, sort_order").order("sort_order").order("id").abortSignal(signal),
    allRows((from, to) =>
      db
        .from("products")
        .select("id, app_id, slug, name, brand, description, category_id, subcategory, asin, store, affiliate_url, link_status, image_url, image_alt, image_source, keywords, status")
        .order("app_id")
        .range(from, to)
        .abortSignal(signal),
    ),
    allRows((from, to) => db.from("favorites").select("app_id, product_id, category_id, editorial_note, featured, sort_order, status, published_at, origin").order("sort_order").order("app_id").range(from, to).abortSignal(signal)),
    allRows((from, to) => db.from("deals").select("app_id, product_id, category_id, headline, summary, highlights, status, published_at, valid_until").order("published_at", { ascending: false }).order("app_id").range(from, to).abortSignal(signal)),
  ]);
  const error = categories.error ?? products.error ?? favorites.error ?? deals.error;
  if (error) throw new Error(`Supabase: ${error.code} ${error.message}`);
  // Una web sin ningún producto no es un cambio del panel: es un fallo de permisos o de carga.
  if (!products.data!.length || !categories.data!.length) throw new Error("Supabase ha devuelto un catálogo vacío");
  return { categories: categories.data!, products: products.data!, favorites: favorites.data!, deals: deals.data! };
}

/**
 * Se comparte entre todas las páginas y visitas. Se renueva al guardar en el panel y,
 * por si alguien edita directamente en Supabase, cada hora. Si la renovación falla, se
 * sigue usando la última lectura buena durante 30 días como máximo.
 */
async function remoteCatalog(url: string, key: string): Promise<Catalog> {
  "use cache: remote";
  cacheTag(CATALOG_TAG);
  cacheLife({ stale: 300, revalidate: 3600, expire: 30 * 24 * 3600 });
  return catalogFromRows(await readRows(url, key));
}

export async function getCatalog(): Promise<Catalog> {
  if (!supabaseConfig) return localCatalog;
  try {
    return await remoteCatalog(supabaseConfig.url, supabaseConfig.key);
  } catch (e) {
    // Al compilar no se publica una web con datos viejos: se queda la versión anterior.
    if (process.env.NEXT_PHASE === "phase-production-build") throw e;
    console.error(`[catalogo] Supabase no responde y no hay lectura guardada: ${e instanceof Error ? e.message : "error desconocido"}`);
    // Sin chollos: los de los archivos podrían haberse retirado ya en el panel.
    return { ...localCatalog, deals: [] };
  }
}

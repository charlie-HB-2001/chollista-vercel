/**
 * Capa de acceso a datos.
 *
 * Hoy lee los archivos de src/data. Para conectar Supabase, sustituye la
 * implementación de estas funciones por consultas (manteniendo las firmas)
 * y el resto de la web seguirá funcionando igual.
 */
import { categories, categoryById } from "@/data/categories";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { productById as rawProductById, products } from "@/data/products";
import verificationData from "@/data/verifications.json";
import type { Category, DealPublication, FavoritePublication, Product } from "./types";
import { applyLinkCheck, applyPriceCheck, type VerificationFile } from "./verification";

const checks = verificationData as VerificationFile;
const productById: Record<string, Product> = Object.fromEntries(
  products.map((p) => [p.id, applyLinkCheck(p, checks.links[p.id])]),
);

export type FavoriteEntry = FavoritePublication & { featured: boolean; product: Product; category: Category };
export type DealEntry = DealPublication & { product: Product; category: Category };

export function getCategories(): Category[] {
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getProducts(): Product[] {
  return products.map((p) => productById[p.id]);
}

export function getFavorites(): FavoriteEntry[] {
  return favorites
    .filter((f) => f.status === "published")
    .map((f) => ({ ...f, product: productById[f.productId], category: categoryById[f.categoryId] }))
    .filter((f) => f.product && f.product.status !== "rejected" && f.product.status !== "archived")
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getFavoritesByCategory(): { category: Category; items: FavoriteEntry[] }[] {
  const all = getFavorites();
  return getCategories()
    .map((category) => ({ category, items: all.filter((f) => f.categoryId === category.id) }))
    .filter((g) => g.items.length > 0);
}

export function getFeaturedFavorites(limit = 8): FavoriteEntry[] {
  return getFavorites().filter((f) => f.featured).slice(0, limit);
}

/** Todos los chollos con sus comprobaciones aplicadas, también los terminados. */
export function getAllDeals(): DealEntry[] {
  return deals
    .filter((d) => rawProductById[d.productId])
    .map((d) => {
      const product = productById[d.productId];
      return { ...applyPriceCheck(d, product.asin, checks.prices[d.id]), product, category: categoryById[d.categoryId] };
    });
}

export function getDeals(): DealEntry[] {
  return getAllDeals()
    .filter((d) => d.status === "published")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getLatestDeals(limit = 3): DealEntry[] {
  return getDeals().slice(0, limit);
}

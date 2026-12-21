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
import { productById, products } from "@/data/products";
import type { Category, DealPublication, FavoritePublication, Product } from "./types";

export type FavoriteEntry = FavoritePublication & { featured: boolean; product: Product; category: Category };
export type DealEntry = DealPublication & { product: Product; category: Category };

export function getCategories(): Category[] {
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getProducts(): Product[] {
  return products;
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

export function getDeals(): DealEntry[] {
  return deals
    .filter((d) => d.status === "published")
    .map((d) => ({ ...d, product: productById[d.productId], category: categoryById[d.categoryId] }))
    .filter((d) => d.product)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getLatestDeals(limit = 3): DealEntry[] {
  return getDeals().slice(0, limit);
}

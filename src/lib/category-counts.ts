import { groupOf, type GroupId } from "@/data/category-groups";
import type { CategoryId } from "./types";

export interface Publication {
  productId: string;
  categoryId: CategoryId;
}

/**
 * Único recuento por categoría: lo usan el menú, la portada, las páginas de
 * categoría y los filtros. Cuenta productos, no publicaciones: uno que esté en
 * Favoritos y en Chollos suma una sola vez.
 */
export function countByGroup(items: Publication[]): Partial<Record<GroupId, number>> {
  const products = new Map<GroupId, Set<string>>();
  for (const { productId, categoryId } of items) {
    const group = groupOf(categoryId);
    if (group) products.set(group, (products.get(group) ?? new Set()).add(productId));
  }
  return Object.fromEntries([...products].map(([group, ids]) => [group, ids.size]));
}

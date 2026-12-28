import type { CategoryId } from "@/lib/types";

/**
 * Agrupaciones de navegación (menú lateral, chips y páginas de categoría).
 * No modifican las categorías de los productos: «Hogar» reúne
 * «Limpieza y hogar» y «Básicos de casa».
 */
export type GroupId = "tecnologia" | "hogar" | "cocina" | "belleza" | "cuidado-personal" | "ninos-familia" | "alimentacion" | "moda";

/** Los productos de categorías sin grupo. Tienen filtro en los listados, pero no página propia ni sitio en el menú. */
export const UNGROUPED = "otros";
/** Lo que se puede elegir en el filtro por categoría. */
export type GroupChoice = GroupId | typeof UNGROUPED | "all";

export const inGroup = (group: GroupId | null, choice: GroupChoice) => choice === "all" || (group ?? UNGROUPED) === choice;

export interface CategoryGroup {
  id: GroupId;
  name: string;
  description: string;
  categories: CategoryId[];
}

export const categoryGroups: CategoryGroup[] = [
  { id: "tecnologia", name: "Tecnología", description: "Gadgets útiles para casa, viaje y coche.", categories: ["tecnologia"] },
  { id: "hogar", name: "Hogar", description: "Limpieza, climatización y los básicos que se gastan cada semana.", categories: ["limpieza-hogar", "basicos-casa"] },
  { id: "cocina", name: "Cocina", description: "Utensilios prácticos y bien hechos.", categories: ["cocina"] },
  { id: "belleza", name: "Belleza", description: "Cuidado facial y maquillaje.", categories: ["belleza"] },
  { id: "cuidado-personal", name: "Cuidado personal", description: "Afeitado, depilación e higiene bucal.", categories: ["cuidado-personal"] },
  { id: "ninos-familia", name: "Niños y familia", description: "Juegos y juguetes para disfrutar en casa.", categories: ["ninos-familia"] },
  { id: "alimentacion", name: "Alimentación", description: "Comida, bebida y complementos alimenticios.", categories: ["alimentacion"] },
  { id: "moda", name: "Moda", description: "Ropa, calzado y complementos.", categories: ["moda"] },
];

export const groupById = Object.fromEntries(categoryGroups.map((g) => [g.id, g])) as Record<GroupId, CategoryGroup>;

export function groupOf(categoryId: CategoryId): GroupId | null {
  return categoryGroups.find((g) => g.categories.includes(categoryId))?.id ?? null;
}

import type { Category, CategoryId } from "@/lib/types";

export const categories: Category[] = [
  { id: "tecnologia", name: "Tecnología", description: "Gadgets útiles para el día a día, en casa y en el coche.", sortOrder: 1 },
  { id: "limpieza-hogar", name: "Limpieza y hogar", description: "Herramientas que ahorran tiempo y hacen la casa más cómoda.", sortOrder: 2 },
  { id: "cocina", name: "Cocina", description: "Utensilios prácticos y bien hechos para cocinar mejor.", sortOrder: 3 },
  { id: "belleza", name: "Belleza", description: "Cuidado facial y maquillaje.", sortOrder: 4 },
  { id: "cuidado-personal", name: "Cuidado personal", description: "Afeitado, depilación e higiene bucal.", sortOrder: 5 },
  { id: "basicos-casa", name: "Básicos de casa", description: "Lo que se gasta cada semana, en formatos que compensan.", sortOrder: 6 },
  { id: "ninos-familia", name: "Niños y familia", description: "Juegos y juguetes para disfrutar en casa.", sortOrder: 7 },
  { id: "alimentacion", name: "Alimentación", description: "Comida, bebida y complementos alimenticios.", sortOrder: 8 },
  { id: "otros", name: "Otros", description: "Todo lo que no encaja en otra sección.", sortOrder: 9 },
];

export const categoryById = Object.fromEntries(
  categories.map((c) => [c.id, c]),
) as Record<CategoryId, Category>;

/** Categorías disponibles en el filtro de Chollos, en el orden pedido. */
export const dealFilterCategories: CategoryId[] = [
  "tecnologia",
  "limpieza-hogar",
  "cocina",
  "belleza",
  "cuidado-personal",
  "ninos-familia",
  "alimentacion",
  "otros",
];

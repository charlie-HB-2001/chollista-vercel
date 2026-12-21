import type { Product } from "@/lib/types";
import data from "./products.json";

/**
 * Catálogo canónico de productos.
 *
 * Un producto aparece una sola vez aunque se publique en Favoritos y en Chollos.
 * Las fichas están en products.json para que la importación (npm run catalog:import)
 * pueda añadirlas; las pruebas validan ese archivo completo.
 */
export const products = data as Product[];

export const productById: Record<string, Product> = Object.fromEntries(
  products.map((p) => [p.id, p]),
);

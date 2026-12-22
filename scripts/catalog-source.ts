/** Los datos que usa hoy la web, para los scripts que los copian o comparan. */
import { categories } from "@/data/categories";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { prices } from "@/data/prices";
import { products } from "@/data/products";
import type { CatalogSource } from "@/lib/catalog/snapshot";

export const catalogSource: CatalogSource = { categories, products, favorites, deals, prices };

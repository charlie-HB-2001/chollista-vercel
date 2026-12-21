/** Lectura y escritura de los archivos del catálogo, con copia antes de cada cambio. Solo para scripts. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PriceRecord, Product } from "../types";

const FILES = ["products.json", "prices.json"] as const;

export interface CatalogPaths {
  data: string;
  backups: string;
}
export const defaultPaths = (root: string): CatalogPaths => ({ data: path.join(root, "src/data"), backups: path.join(root, "catalog-backups") });

const read = (dir: string, file: string) => JSON.parse(readFileSync(path.join(dir, file), "utf8"));

export function loadCatalog(dir: string): { products: Product[]; prices: PriceRecord[] } {
  return { products: read(dir, "products.json"), prices: read(dir, "prices.json") };
}

export function backupCatalog(paths: CatalogPaths, now: Date): string {
  const base = path.join(paths.backups, now.toISOString().replace(/[:.]/g, "-"));
  let dir = base;
  for (let i = 2; existsSync(dir); i++) dir = `${base}-${i}`;
  mkdirSync(dir, { recursive: true });
  for (const f of FILES) copyFileSync(path.join(paths.data, f), path.join(dir, f));
  return dir;
}

function writeAtomic(file: string, content: string) {
  writeFileSync(`${file}.tmp`, content);
  renameSync(`${file}.tmp`, file);
}

/** Guarda el catálogo y devuelve la carpeta con la copia de lo que había. */
export function saveCatalog(paths: CatalogPaths, next: { products: Product[]; prices: PriceRecord[] }, now: Date): string {
  const backup = backupCatalog(paths, now);
  writeAtomic(path.join(paths.data, "products.json"), `${JSON.stringify(next.products, null, 2)}\n`);
  writeAtomic(path.join(paths.data, "prices.json"), `${JSON.stringify(next.prices, null, 2)}\n`);
  return backup;
}

/** Recupera una copia. Antes guarda el estado actual, por si hay que deshacer la recuperación. */
export function restoreCatalog(paths: CatalogPaths, from: string, now: Date): string {
  return saveCatalog(paths, loadCatalog(from), now); // si la copia está incompleta, falla antes de escribir
}

/**
 * Copia completa del catálogo en un formato común a los archivos de src/data y a
 * Supabase. Sirve de copia de seguridad, de origen para la carga y para comparar
 * los dos lados. No se conecta a ningún sitio. Ver docs/SUPABASE.md.
 */
import { createHash } from "node:crypto";
import { amazonProductUrl } from "../amazon";
import type { Category, DealPublication, FavoritePublication, PriceRecord, Product } from "../types";
import { hasLink, validateCatalog } from "./validators";

type Row = Record<string, unknown> & { id: string };
const TABLES = ["categories", "products", "favorites", "deals", "prices"] as const;
export type Snapshot = Record<(typeof TABLES)[number], Row[]>;

export interface CatalogSource {
  categories: Category[];
  products: Product[];
  favorites: (FavoritePublication & { featured: boolean })[];
  deals: DealPublication[];
  prices: PriceRecord[];
}

/** Fechas en UTC, nulos en vez de campos ausentes y claves ordenadas: dos copias iguales dan el mismo texto. */
function normalize(value: unknown, key = ""): unknown {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) return value.map((v) => normalize(v));
  if (typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, normalize(v, k)]));
  if (key === "checkedAt") return String(value).slice(0, 10); // se anota por día
  if (/(At|Until)$/.test(key)) return new Date(String(value)).toISOString();
  return value;
}

function table(name: string, rows: unknown): Row[] {
  if (!Array.isArray(rows)) throw new Error(`Falta la lista «${name}»`);
  return (rows.map((r) => normalize(r)) as Row[]).sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Copia de los datos actuales de la web. */
export function takeSnapshot(source: CatalogSource): Snapshot {
  return {
    categories: table("categories", source.categories),
    products: table("products", source.products.map((p) => ({ ...p, reviewNotes: p.reviewNotes ?? null }))),
    favorites: table("favorites", source.favorites.map((f) => ({ ...f, editorialNote: f.editorialNote ?? null }))),
    // El precio de cada chollo ya está en el historial: no se guarda dos veces.
    deals: table("deals", source.deals.map((d) => {
      const row: Partial<DealPublication> = { ...d };
      delete row.pricing;
      return { ...row, sourceReference: d.sourceReference ?? null };
    })),
    prices: table("prices", source.prices),
  };
}

/** Lee una copia guardada o lo que devuelve supabase/consultas/exportar.sql. */
export function parseSnapshot(text: string): Snapshot {
  let data = JSON.parse(text);
  // El editor SQL de Supabase descarga las filas dentro de una lista: [{ "catalogo": {…} }].
  if (Array.isArray(data)) data = data[0];
  data = data?.catalogo ?? data;
  return Object.fromEntries(TABLES.map((t) => [t, table(t, data?.[t])])) as Snapshot;
}

export const serialize = (s: Snapshot) => `${JSON.stringify(s, null, 2)}\n`;
export const checksum = (s: Snapshot) => createHash("sha256").update(serialize(s)).digest("hex");
export const counts = (s: Snapshot) => Object.fromEntries(TABLES.map((t) => [t, s[t].length])) as Record<(typeof TABLES)[number], number>;

/** Todo lo que impediría cargar el catálogo o haría que la carga perdiera algo. Lista vacía si está bien. */
export function snapshotErrors(source: CatalogSource, now: number): string[] {
  const { categories, products, favorites, deals, prices } = source;
  const errors = validateCatalog(products, prices, deals, now);
  const categoryIds = new Set(categories.map((c) => c.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const repeated = (label: string, values: string[]) =>
    errors.push(...[...new Set(values.filter((v, i) => values.indexOf(v) !== i))].map((v) => `${label}: ${v}`));

  repeated("categoría duplicada", categories.map((c) => c.id));
  repeated("identificador de favorito duplicado", favorites.map((f) => f.id));
  repeated("producto repetido en Favoritos", favorites.map((f) => f.productId));
  for (const f of favorites) {
    if (!productById.has(f.productId)) errors.push(`${f.id}: el producto no existe`);
    if (!categoryIds.has(f.categoryId)) errors.push(`${f.id}: la categoría no existe`);
    if (f.editorialNote && hasLink(f.editorialNote)) errors.push(`${f.id}: la nota contiene un enlace`);
  }
  for (const d of deals) {
    if (!categoryIds.has(d.categoryId)) errors.push(`${d.id}: la categoría no existe`);
    if ([d.headline, d.summary, ...d.highlights].some(hasLink)) errors.push(`${d.id}: el texto contiene un enlace`);
    // La valoración se guarda junto al precio que se vio a la vez.
    if (d.rating && !ratingRecord(d, prices)) errors.push(`${d.id}: la valoración no concuerda con ningún precio del historial`);
  }
  return errors;
}

function ratingRecord(d: Pick<DealPublication, "id" | "rating">, prices: PriceRecord[]): PriceRecord | undefined {
  const r = d.rating;
  return prices.find((p) => r && p.dealId === d.id && p.source === r.source && p.verifiedAt === r.verifiedAt && Date.parse(p.observedAt) === Date.parse(r.observedAt));
}

/** Diferencias entre dos copias. Lista vacía si son iguales. */
export function compareSnapshots(expected: Snapshot, actual: Snapshot): string[] {
  const out: string[] = [];
  for (const t of TABLES) {
    if (expected[t].length !== actual[t].length) out.push(`${t}: se esperaban ${expected[t].length} registros y hay ${actual[t].length}`);
    const found = new Map(actual[t].map((r) => [r.id, r]));
    for (const row of expected[t]) {
      const other = found.get(row.id);
      if (!other) {
        out.push(`${t}: falta ${row.id}`);
        continue;
      }
      for (const key of new Set([...Object.keys(row), ...Object.keys(other)]))
        if (JSON.stringify(row[key] ?? null) !== JSON.stringify(other[key] ?? null))
          out.push(`${t}: ${row.id}, «${key}» es ${JSON.stringify(other[key] ?? null)} y debería ser ${JSON.stringify(row[key] ?? null)}`);
      found.delete(row.id);
    }
    out.push(...[...found.keys()].map((id) => `${t}: sobra ${id}`));
  }
  return out;
}

/** Enlace a Amazon de cada producto, para comprobar que no cambia ninguno. */
export const amazonLinks = (s: Snapshot) => new Map(s.products.map((p) => [p.id, amazonProductUrl(p.asin as string | null)]));

/** Rellena la plantilla de supabase/consultas/cargar.sql. El catálogo va como texto literal, no como SQL. */
export function loadSql(template: string, s: Snapshot): string {
  const json = JSON.stringify(s);
  if (json.includes("$catalogo$")) throw new Error("Un texto del catálogo contiene «$catalogo$», que cortaría el SQL");
  if (template.split("{{CATALOGO}}").length !== 2) throw new Error("La plantilla debe contener {{CATALOGO}} una sola vez");
  return template.replace("{{CATALOGO}}", () => json);
}

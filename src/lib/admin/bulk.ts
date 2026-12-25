/** Cambios de varios productos en un solo envío. Funciones puras, con pruebas en tests/bulk.test.ts. */
import { LIMITS } from "../catalog/validators";
import type { Enum } from "./database.types";
import { FormReader, readKeywords } from "./forms";
import { productStatus } from "./labels";

export const MAX_CHANGES = 50;
export const bulkFields = ["name", "brand", "category_id", "status", "description", "keywords"] as const;
export type BulkField = (typeof bulkFields)[number];
export type BulkValues = Record<BulkField, string>;

/** Solo viajan los campos tocados: el resto de la ficha se queda como esté. */
export interface BulkChange {
  id: string;
  updatedAt: string;
  values: Partial<BulkValues>;
}

export interface ProductPatch {
  name?: string;
  brand?: string | null;
  category_id?: string;
  status?: Enum<"product_status">;
  description?: string;
  keywords?: string[];
}

const isText = (value: unknown): value is string => typeof value === "string";

/** Lee lo que manda el navegador. null si no tiene la forma esperada: no lo ha enviado nuestra página. */
export function parseChanges(raw: string): BulkChange[] | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const out: BulkChange[] = [];
  for (const item of data as Partial<BulkChange>[]) {
    if (!item || !isText(item.id) || !isText(item.updatedAt) || typeof item.values !== "object" || !item.values) return null;
    const values = Object.entries(item.values);
    if (!values.every(([field, value]) => (bulkFields as readonly string[]).includes(field) && isText(value))) return null;
    if (values.length > 0) out.push({ id: item.id, updatedAt: item.updatedAt, values: Object.fromEntries(values) });
  }
  return new Set(out.map((c) => c.id)).size === out.length ? out : null;
}

/** Valida los campos tocados de un producto con las mismas reglas que su ficha. */
export function readPatch({ id, values }: BulkChange, categoryIds: string[]): { patch: ProductPatch; errors: Record<string, string> } {
  const form = new FormData();
  form.set("id", id);
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  const f = new FormReader(form);
  f.id("id");
  const patch: ProductPatch = {};
  if (values.name !== undefined) patch.name = f.text("name", { max: LIMITS.name, isPublic: true });
  if (values.brand !== undefined) patch.brand = f.optional("brand", { max: LIMITS.brand, isPublic: true });
  if (values.category_id !== undefined) patch.category_id = f.oneOf("category_id", categoryIds);
  if (values.status !== undefined) patch.status = f.oneOf("status", Object.keys(productStatus) as Enum<"product_status">[]);
  if (values.description !== undefined) patch.description = f.text("description", { max: LIMITS.description, isPublic: true });
  if (values.keywords !== undefined) patch.keywords = readKeywords(f);
  return { patch, errors: f.errors };
}

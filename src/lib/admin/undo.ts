/** Deshacer un cambio anotado en la auditoría. Funciones puras, con pruebas en tests/undo.test.ts. */
import type { Json, Row } from "./database.types";

/**
 * Columnas que se pueden devolver a su valor anterior. Lo demás tiene su propia acción, con sus comprobaciones:
 * el ASIN y la verificación del enlace, los permisos de los canales y los accesos.
 */
const COLUMNS = {
  products: ["name", "brand", "description", "category_id", "subcategory", "keywords", "status", "review_notes"],
  favorites: ["category_id", "editorial_note", "featured", "sort_order", "status", "published_at"],
  deals: ["headline", "summary", "highlights", "valid_until", "category_id", "status", "published_at"],
  categories: ["name", "description", "sort_order", "is_active"],
} as const;
export type UndoTable = keyof typeof COLUMNS;

export const MAX_UNDO = 50;

type Entry = Pick<Row<"audit_log">, "action" | "table_name" | "changes">;
type Changes = Record<string, [Json, Json]>;

export const changesOf = (entry: Entry) => (entry.changes ?? {}) as Changes;

/** Solo las correcciones, y solo si todo lo que cambiaron se puede devolver. */
export function canUndo(entry: Entry): entry is Entry & { table_name: UndoTable } {
  const columns = COLUMNS[entry.table_name as UndoTable] as readonly string[] | undefined;
  const changed = Object.keys(changesOf(entry));
  return entry.action === "update" && columns !== undefined && changed.length > 0 && changed.every((c) => columns.includes(c));
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Valores que hay que devolver. `{}` si ya están como antes; null si alguien los ha vuelto a cambiar después. */
export function undoPatch(entry: Entry, current: Record<string, unknown>): Record<string, Json> | null {
  const patch: Record<string, Json> = {};
  for (const [column, [before, after]] of Object.entries(changesOf(entry))) {
    if (same(current[column], before)) continue;
    if (!same(current[column], after)) return null;
    patch[column] = before ?? null;
  }
  return patch;
}

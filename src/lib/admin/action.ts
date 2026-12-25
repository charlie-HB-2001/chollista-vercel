import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { getAccess, type Db, type Panel, type Role } from "./access";
import { FormReader, type ActionState } from "./forms";

export const failed = (message: string, errors?: Record<string, string>): ActionState => ({ ok: false, message, errors });
export const invalid = (f: FormReader) => failed("Revisa los campos marcados.", f.errors);

interface DbError {
  code?: string;
  message: string;
}

/** Explica un rechazo de la base de datos sin enseñar detalles internos. */
export function explain(error: DbError): ActionState {
  switch (error.code) {
    case "42501":
      return failed("La base de datos no permite esta acción con tu acceso.");
    case "23505":
      return failed("Ya existe otro registro con ese mismo valor.");
    case "23503":
      return failed("No se puede: hay otros registros que dependen de este.");
    case "23514":
      return failed(error.message.startsWith("Tiene que quedar") ? "Tiene que quedar al menos un propietario." : "La base de datos ha rechazado los datos porque incumplen una regla del catálogo.");
    case "P0001": // mensajes escritos por nosotros en las migraciones
      return failed(`${error.message}.`);
    default:
      console.error("panel:", error.code, error.message);
      return failed("No se ha podido guardar. Vuelve a intentarlo.");
  }
}

/** Una escritura que no toca ninguna fila: otra persona se ha adelantado, o la política no deja verla. */
export function written(result: { data: unknown[] | null; error: DbError | null }, message: string): ActionState {
  if (result.error) return explain(result.error);
  if (!result.data?.length) return failed("No se ha guardado nada: el registro ha cambiado desde que abriste esta página o tu acceso no lo permite. Recarga y vuelve a intentarlo.");
  return { ok: true, message };
}

/**
 * Envuelve cada acción del panel: comprueba sesión, segundo factor y papel en el
 * servidor antes de ejecutarla. Una acción se puede llamar sin pasar por la página.
 */
export async function run(role: Role, form: FormData, task: (panel: Panel, f: FormReader) => Promise<ActionState>): Promise<ActionState> {
  const access = await getAccess();
  if (access.state !== "ok") return failed("Tu sesión ha caducado o no tiene acceso. Vuelve a entrar.");
  if (role === "owner" && access.role !== "owner") return failed("Solo el propietario puede hacer esto.");
  const state = await task(access, new FormReader(form));
  if (state.ok) {
    revalidatePath("/admin", "layout");
    updateTag(CATALOG_TAG); // la próxima visita a la web pública ya ve el cambio
  }
  return state;
}

export async function categoryIds(db: Db): Promise<string[]> {
  const { data, error } = await db.from("categories").select("id");
  if (error) throw new Error("No se han podido leer las categorías", { cause: error });
  return data.map((c) => c.id);
}

/** Un producto, su Favorito y sus chollos cambian juntos de categoría. El que ya tuviera otra distinta la conserva. */
export async function moveCategory(db: Db, productId: string, from: string, to: string): Promise<ActionState | null> {
  if (from === to) return null;
  const results = await Promise.all([
    db.from("products").update({ category_id: to }).eq("id", productId).eq("category_id", from),
    db.from("favorites").update({ category_id: to }).eq("product_id", productId).eq("category_id", from),
    db.from("deals").update({ category_id: to }).eq("product_id", productId).eq("category_id", from),
  ]);
  const failure = results.find((r) => r.error)?.error;
  return failure ? explain(failure) : null;
}

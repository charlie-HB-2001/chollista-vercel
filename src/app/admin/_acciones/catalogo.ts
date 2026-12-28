"use server";

import { redirect } from "next/navigation";
import { allRows } from "@/lib/all-rows";
import { LIMITS } from "@/lib/catalog/validators";
import { categoryIds, explain, failed, invalid, moveCategory, run, written } from "@/lib/admin/action";
import type { Db } from "@/lib/admin/access";
import { differentNote } from "@/lib/admin/completeness";
import { MAX_CHANGES, parseChanges, readPatch } from "@/lib/admin/bulk";
import { endFromText } from "@/lib/admin/end-date";
import { FormReader, readDeal, readHighlights, readProduct, slugify, type ActionState } from "@/lib/admin/forms";
import { MAX_MARKED, dealChange, dealStatusChoices, endChoices, readMarked, whyNotPublishable, type DealStatusChoice, type Marked } from "@/lib/admin/marked";
import { newOrders } from "@/lib/admin/reorder";
import { productList, withParams } from "@/lib/admin/queries";
import { linksInText } from "@/lib/telegram/paste";
import { resolveShortLinks } from "@/lib/telegram/short-links";
import { linkedAsins, suggestProducts } from "@/lib/telegram/suggest";

type Prev = ActionState | null;
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date());

// ---------- Productos ----------

export async function createProduct(_: Prev, form: FormData): Promise<ActionState> {
  let id = "";
  let postId = "";
  const state = await run("editor", form, async ({ db }, f) => {
    if (f.raw("post_id")) postId = f.id("post_id");
    const values = readProduct(f, await categoryIds(db));
    const asin = f.asin("asin");
    const slug = slugify(values.name);
    if (values.name && !slug) f.fail("name", "Tiene que llevar alguna letra o número");
    if (!f.valid) return invalid(f);
    // Entra sin verificar y sin publicar: el enlace se comprueba después, a mano.
    const { data, error } = await db
      .from("products")
      .insert({ ...values, asin, slug, status: "pending_review", link_status: "pending_review", source_reference: "Alta en el panel" })
      .select("id")
      .single();
    if (error?.code === "23505") return failed(error.message.includes("asin") ? "Ya hay un producto con ese ASIN." : "Ya hay un producto con ese título.");
    if (error) return explain(error);
    id = data.id;
    return { ok: true, message: "Producto creado." };
  });
  if (state.ok) redirect(`/admin/productos/${id}${postId ? `?mensaje=${postId}` : ""}`);
  return state;
}

export async function updateProduct(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const values = readProduct(f, await categoryIds(db));
    const status = f.oneOf("status", ["active", "pending_review", "unavailable", "archived", "rejected"]);
    if (!f.valid) return invalid(f);
    const before = await db.from("products").select("category_id").eq("id", id).maybeSingle();
    if (before.error) return explain(before.error);
    const saved = written(await db.from("products").update({ ...values, status }).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"), "Producto guardado.");
    if (!saved.ok || !before.data) return saved;
    return (await moveCategory(db, id, before.data.category_id, values.category_id)) ?? saved;
  });
}

export type BulkState = ActionState & { saved?: string[]; /** Error de cada campo, o de la fila entera en `row`, por producto. */ rowErrors?: Record<string, Record<string, string>> };

/** Guarda los cambios de varios productos. Si algún campo no vale, no guarda ninguno. */
export async function updateProducts(_: BulkState | null, form: FormData): Promise<BulkState> {
  const saved: string[] = [];
  const rowErrors: Record<string, Record<string, string>> = {};
  const state = await run("editor", form, async ({ db }, f) => {
    const changes = parseChanges(f.raw("changes"));
    if (!changes) return failed("No se han entendido los cambios. Recarga la página y vuelve a intentarlo.");
    if (changes.length === 0) return failed("No has cambiado nada.");
    if (changes.length > MAX_CHANGES) return failed(`Guarda como mucho ${MAX_CHANGES} productos cada vez.`);
    const categories = await categoryIds(db);
    const patches = changes.map((change) => {
      const { patch, errors } = readPatch(change, categories);
      if (Object.keys(errors).length) rowErrors[change.id] = errors;
      return { ...change, patch };
    });
    const wrong = Object.keys(rowErrors).length;
    if (wrong) return failed(`No se ha guardado nada: revisa ${wrong === 1 ? "el producto marcado" : `los ${wrong} productos marcados`}.`);

    const before = await db.from("products").select("id, category_id").in("id", patches.map((p) => p.id));
    if (before.error) return explain(before.error);
    const categoryOf = new Map(before.data.map((p) => [p.id, p.category_id]));
    const save = async ({ id, updatedAt, patch }: (typeof patches)[number]) => {
      const result = await db.from("products").update(patch).eq("id", id).eq("updated_at", updatedAt).select("id");
      if (result.error) rowErrors[id] = { row: explain(result.error).message };
      else if (!result.data.length) rowErrors[id] = { row: "Ha cambiado desde que abriste esta página. Descarta tus cambios para ver cómo está ahora." };
      else {
        saved.push(id);
        const moved = patch.category_id && (await moveCategory(db, id, categoryOf.get(id)!, patch.category_id));
        if (moved) rowErrors[id] = { row: `El producto se ha guardado, pero no la categoría de su Favorito o sus chollos. ${moved.message}` };
      }
    };
    // De diez en diez, para no abrir cincuenta conexiones a la vez.
    for (let i = 0; i < patches.length; i += 10) await Promise.all(patches.slice(i, i + 10).map(save));

    const failures = Object.keys(rowErrors).length;
    const count = saved.length === 1 ? "1 producto guardado." : `${saved.length} productos guardados.`;
    // Con algo guardado la web tiene que actualizarse aunque otro haya fallado.
    return { ok: saved.length > 0, message: [saved.length > 0 && count, failures > 0 && `${failures} con problemas: están marcados.`].filter(Boolean).join(" ") };
  });
  return { ...state, saved, rowErrors };
}

type RowChange = (item: Marked) => PromiseLike<string | { data: unknown[] | null; error: { code?: string; message: string } | null }>;

/** Aplica el mismo cambio a cada registro marcado. `prepare` lee lo elegido y devuelve cómo se guarda cada uno, o el motivo para no empezar. */
async function changeMarked(form: FormData, [one, many]: [string, string], prepare: (db: Db, f: FormReader, items: Marked[]) => Promise<ActionState | RowChange>): Promise<BulkState> {
  const saved: string[] = [];
  const rowErrors: Record<string, Record<string, string>> = {};
  const state = await run("editor", form, async ({ db }, f) => {
    const items = readMarked(f.raw("items"));
    if (!items) return failed("No se han entendido los cambios. Recarga la página y vuelve a intentarlo.");
    if (items.length === 0) return failed("No has marcado ninguno.");
    if (items.length > MAX_MARKED) return failed(`Cambia como mucho ${MAX_MARKED} cada vez.`);
    const change = await prepare(db, f, items);
    if (typeof change !== "function") return change;
    const apply = async (item: Marked) => {
      const result = await change(item);
      const problem = typeof result === "string" ? result : result.error ? explain(result.error).message : result.data?.length ? null : "Ha cambiado desde que abriste esta página. Ahora se ve como está: vuelve a aplicarlo si aún hace falta.";
      if (problem) rowErrors[item.id] = { row: problem };
      else saved.push(item.id);
    };
    for (let i = 0; i < items.length; i += 10) await Promise.all(items.slice(i, i + 10).map(apply));
    const failures = items.length - saved.length;
    return { ok: saved.length > 0, message: [saved.length > 0 && `${saved.length} ${saved.length === 1 ? one : many}.`, failures > 0 && `${failures} sin cambiar: el motivo está en su fila.`].filter(Boolean).join(" ") };
  });
  return { ...state, saved, rowErrors };
}

/** Archiva el producto repetido. Deja de verse en Favoritos y en Chollos, y se puede recuperar en su ficha. */
export async function archiveDuplicate(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    if (!f.valid) return invalid(f);
    return written(await db.from("products").update({ status: "archived" }).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"), "Producto archivado.");
  });
}

/** Anota en uno de los dos que son productos distintos, para no volver a proponerlos. */
export async function keepBoth(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const other = f.id("other");
    if (!f.valid) return invalid(f);
    const { data, error } = await db.from("products").select("id, asin, review_notes, updated_at").in("id", [id, other]);
    if (error) return explain(error);
    const [one, two] = [id, other].map((key) => data.find((p) => p.id === key));
    if (!one || !two) return failed("Uno de los dos productos ya no existe.");
    const review_notes = [one.review_notes, differentNote(two.asin ?? two.id)].filter(Boolean).join("\n");
    if (review_notes.length > 1000) return failed("Las notas internas del primer producto están llenas. Acórtalas en su ficha.");
    return written(await db.from("products").update({ review_notes }).eq("id", id).eq("updated_at", one.updated_at).select("id"), "Anotado: son distintos.");
  });
}

/** Cambiar el ASIN anula la comprobación anterior: era de otra ficha. */
export async function changeAsin(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const asin = f.asin("asin");
    if (!f.raw("asin")) f.fail("asin", "Escribe el ASIN o la dirección de la ficha");
    if (!f.valid) return invalid(f);
    const result = await db
      .from("products")
      .update({ asin, link_status: "pending_review", verification_method: null, verified_on: null, verification_reference: null, source_url: null })
      .eq("id", id)
      .eq("updated_at", f.raw("updated_at"))
      .select("id");
    if (result.error?.code === "23505") return failed("Ya hay un producto con ese ASIN.");
    return written(result, "ASIN cambiado. El enlace queda sin verificar hasta que lo compruebes.");
  });
}

export async function verifyLink(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const reference = f.text("reference", { max: LIMITS.reference });
    const activate = f.checked("activate");
    if (!f.checked("confirmed")) f.fail("confirmed", "Confirma que has abierto la ficha");
    if (!f.valid) return invalid(f);
    return written(
      await db
        .from("products")
        .update({ link_status: "verified", verification_method: "manual", verified_on: today(), verification_reference: reference, ...(activate && { status: "active" as const }) })
        .eq("id", id)
        .eq("updated_at", f.raw("updated_at"))
        .or("asin.not.is.null,store_url.not.is.null")
        .select("id"),
      activate ? "Enlace verificado y producto activo." : "Enlace marcado como verificado.",
    );
  });
}

/** Marca el dato como no verificado y borra la comprobación, que queda en la auditoría. */
export async function unverifyLink(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    if (!f.valid) return invalid(f);
    return written(
      await db
        .from("products")
        .update({ link_status: "pending_review", verification_method: null, verified_on: null, verification_reference: null })
        .eq("id", id)
        .eq("updated_at", f.raw("updated_at"))
        .select("id"),
      "Marcado como no verificado.",
    );
  });
}

// ---------- Favoritos ----------

export async function addFavorite(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const productId = f.id("product_id");
    if (!f.valid) return invalid(f);
    const [product, last] = await Promise.all([
      db.from("products").select("category_id").eq("id", productId).maybeSingle(),
      db.from("favorites").select("sort_order").eq("origin", "editorial").order("sort_order", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (product.error ?? last.error) return explain((product.error ?? last.error)!);
    if (!product.data) return failed("El producto no existe.");
    const { error } = await db.from("favorites").insert({ product_id: productId, category_id: product.data.category_id, sort_order: (last.data?.sort_order ?? 0) + 1, status: "draft" });
    if (error?.code === "23505") return failed("Este producto ya está en Favoritos.");
    return error ? explain(error) : { ok: true, message: "Añadido a Favoritos como borrador." };
  });
}

/** Activar o desactivar un Favorito no toca el producto ni sus chollos. */
export async function setFavoriteStatus(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const status = f.oneOf("status", ["published", "archived"]);
    if (!f.valid) return invalid(f);
    const current = await db.from("favorites").select("published_at").eq("id", id).maybeSingle();
    if (current.error) return explain(current.error);
    const published_at = status === "published" ? (current.data?.published_at ?? new Date().toISOString()) : (current.data?.published_at ?? null);
    return written(
      await db.from("favorites").update({ status, published_at }).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"),
      status === "published" ? "Favorito activado." : "Favorito desactivado.",
    );
  });
}

/** Activa, desactiva o destaca los Favoritos marcados. */
export async function updateFavorites(_: BulkState | null, form: FormData): Promise<BulkState> {
  return changeMarked(form, ["Favorito cambiado", "Favoritos cambiados"], async (db, f, items) => {
    const status = f.oneOf("status", ["", "published", "archived"]);
    const featured = f.oneOf("featured", ["", "si", "no"]);
    if (!f.valid || (!status && !featured)) return failed("Elige qué quieres cambiar.");
    const { data, error } = await db.from("favorites").select("id, published_at").in("id", items.map((x) => x.id));
    if (error) return explain(error);
    const publishedAt = new Map(data.map((x) => [x.id, x.published_at]));
    const now = new Date().toISOString();
    return async ({ id, updatedAt }) =>
      db
        .from("favorites")
        .update({ ...(status && { status, published_at: publishedAt.get(id) ?? (status === "published" ? now : null) }), ...(featured && { featured: featured === "si" }) })
        .eq("id", id)
        .eq("updated_at", updatedAt)
        .select("id");
  });
}

export async function updateFavorite(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const values = {
      category_id: f.oneOf("category_id", await categoryIds(db)),
      editorial_note: f.optional("editorial_note", { max: 400, isPublic: true }),
      featured: f.checked("featured"),
      sort_order: f.integer("sort_order", { min: 0, max: 9999 }),
    };
    if (!f.valid) return invalid(f);
    const before = await db.from("favorites").select("product_id, category_id").eq("id", id).maybeSingle();
    if (before.error) return explain(before.error);
    const saved = written(await db.from("favorites").update(values).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"), "Favorito guardado.");
    if (!saved.ok || !before.data) return saved;
    return (await moveCategory(db, before.data.product_id, before.data.category_id, values.category_id)) ?? saved;
  });
}

const MAX_ORDERED = 5000;

/** Guarda el orden de una categoría y cuáles pueden salir en la portada. */
export async function arrangeFavorites(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const wanted = f.raw("order").split(",").filter(Boolean);
    const featured = new Set(f.raw("featured").split(",").filter(Boolean));
    const seen = new Set(f.raw("seen").split(","));
    if (wanted.length === 0 || wanted.length > MAX_ORDERED) return failed("No se ha entendido el orden. Recarga la página y vuelve a intentarlo.");
    const { data, error } = await allRows((from, to) => db.from("favorites").select("id, sort_order, featured, published_at, updated_at").eq("category_id", f.raw("category_id")).eq("status", "published").order("id").range(from, to));
    if (error) return explain(error);
    // Lo que haya entrado mientras tanto se queda donde esté.
    const ids = new Set(wanted);
    const items = data!.filter((x) => ids.has(x.id));
    if (items.length !== wanted.length || items.some((x) => !seen.has(`${x.id}|${x.updated_at}`))) return failed("La lista ha cambiado desde que abriste esta página. Recárgala y vuelve a ordenarla.");
    const orders = newOrders(items.map((x) => ({ id: x.id, order: x.sort_order, publishedAt: x.published_at })), wanted);
    const changed = items.filter((x) => orders.has(x.id) || x.featured !== featured.has(x.id));
    if (changed.length === 0) return failed("No has cambiado nada.");
    for (let i = 0; i < changed.length; i += 10) {
      const results = await Promise.all(changed.slice(i, i + 10).map((x) => db.from("favorites").update({ sort_order: orders.get(x.id) ?? x.sort_order, featured: featured.has(x.id) }).eq("id", x.id)));
      const failure = results.find((r) => r.error)?.error;
      if (failure) return { ...explain(failure), message: "Se ha cortado a medias. Recarga la página para ver cómo ha quedado." };
    }
    return { ok: true, message: "Orden guardado." };
  });
}

// ---------- Chollos ----------

async function publishable(db: Db, productId: string, validUntil: string | null): Promise<ActionState | null> {
  const { data, error } = await db.from("products").select("status, link_status").eq("id", productId).maybeSingle();
  if (error) return explain(error);
  const problem = whyNotPublishable(data, validUntil, Date.now());
  return problem ? failed(problem) : null;
}

/** Busca el producto de un mensaje pegado y lleva al formulario que toca, con lo que se haya reconocido. No guarda nada. */
export async function startDeal(_: Prev, form: FormData): Promise<ActionState> {
  let target = "";
  const state = await run("editor", form, async ({ db }, f) => {
    const text = f.text("message", { max: 4096 });
    if (!f.valid) return invalid(f);
    const links = linksInText(text);
    const direct = linkedAsins(links);
    const asins = direct.length > 0 ? direct : await resolveShortLinks(links);
    const fin = endFromText(text, new Date().toISOString()) ?? "";
    const products = await productList(db);
    const known = products.filter((p) => p.asin && asins.includes(p.asin));
    if (known.length === 1 && asins.length === 1) {
      target = withParams("/admin/chollos/nuevo", { producto: known[0].id, fin });
    } else if (asins.length === 1) {
      target = withParams("/admin/productos/nuevo", { asin: asins[0] });
    } else {
      const similar = asins.length > 1 ? known : suggestProducts(text, products);
      if (similar.length === 0) return failed(asins.length > 1 ? "Enlaza varios productos y ninguno está en el catálogo. Pega el enlace de uno solo." : "No se ha reconocido el producto. Elígelo en la lista o añádelo al catálogo.");
      target = withParams("/admin/chollos/nuevo", { parecidos: similar.slice(0, 5).map((p) => p.id).join(","), fin });
    }
    return { ok: true, message: "" };
  });
  if (target) redirect(target);
  return state;
}

export async function createDeal(_: Prev, form: FormData): Promise<ActionState> {
  let id = "";
  const state = await run("editor", form, async ({ db }, f) => {
    const product_id = f.id("product_id");
    const values = { ...readDeal(f, await categoryIds(db)), highlights: readHighlights(f), source_reference: f.optional("source_reference", { max: LIMITS.reference }) };
    if (!f.valid) return invalid(f);
    const { data, error } = await db.from("deals").insert({ ...values, product_id, status: "pending" }).select("id").single();
    if (error) return explain(error);
    id = data.id;
    return { ok: true, message: "Chollo creado." };
  });
  if (state.ok) redirect(`/admin/chollos/${id}`);
  return state;
}

export async function updateDeal(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const values = { ...readDeal(f, await categoryIds(db)), highlights: readHighlights(f), source_reference: f.optional("source_reference", { max: LIMITS.reference }) };
    if (!f.valid) return invalid(f);
    const current = await db.from("deals").select("published_at").eq("id", id).maybeSingle();
    if (current.data?.published_at && values.valid_until && Date.parse(values.valid_until) <= Date.parse(current.data.published_at))
      return failed("Revisa los campos marcados.", { valid_until: "Tiene que ser posterior a la publicación" });
    return written(await db.from("deals").update(values).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"), "Chollo guardado.");
  });
}

const dealMessages = { published: "Chollo publicado.", pending: "Chollo en pausa.", unavailable: "Chollo retirado.", expired: "Chollo marcado como caducado.", pending_review: "Chollo marcado para revisar." };

export async function setDealStatus(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const status = f.oneOf("status", Object.keys(dealMessages) as (keyof typeof dealMessages)[]);
    if (!f.valid) return invalid(f);
    const { data: deal, error } = await db.from("deals").select("product_id, published_at, valid_until").eq("id", id).maybeSingle();
    if (error) return explain(error);
    if (!deal) return failed("El chollo no existe.");
    if (status === "published") {
      const problem = await publishable(db, deal.product_id, deal.valid_until);
      if (problem) return problem;
    }
    const published_at = status === "published" ? (deal.published_at ?? new Date().toISOString()) : deal.published_at;
    return written(await db.from("deals").update({ status, published_at }).eq("id", id).eq("updated_at", f.raw("updated_at")).select("id"), dealMessages[status]);
  });
}

/** Fecha de fin y estado de los chollos marcados. El que no se pueda cambiar se queda como estaba y los demás se guardan. */
export async function updateDeals(_: BulkState | null, form: FormData): Promise<BulkState> {
  return changeMarked(form, ["chollo cambiado", "chollos cambiados"], async (db, f, items) => {
    const end = f.oneOf("end", ["", ...endChoices.map((c) => c.value)]);
    const status = f.oneOf("status", ["", ...dealStatusChoices.map((c) => c.value)] as ("" | DealStatusChoice)[]);
    if (!f.valid || (!end && !status)) return failed("Elige qué quieres cambiar.");
    const { data, error } = await db.from("deals").select("id, published_at, valid_until, products(status, link_status)").in("id", items.map((x) => x.id));
    if (error) return explain(error);
    const deals = new Map(data.map((d) => [d.id, d]));
    const now = Date.now();
    return async ({ id, updatedAt }) => {
      const deal = deals.get(id);
      if (!deal) return "El chollo ya no existe.";
      const change = dealChange(deal, { end, status }, now);
      if (!change.patch) return change.error;
      return db.from("deals").update(change.patch).eq("id", id).eq("updated_at", updatedAt).select("id");
    };
  });
}

/** El historial de precios solo crece: un precio equivocado se corrige anotando otro. */
export async function addPrice(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const deal_id = f.id("deal_id");
    const price = f.price("price");
    if (!f.raw("price")) f.fail("price", "Es obligatorio");
    const previous_price = f.price("previous_price");
    if (price !== null && previous_price !== null && previous_price <= price) f.fail("previous_price", "Tiene que ser mayor que el precio");
    const reference = f.text("reference", { max: LIMITS.reference, isPublic: true });
    const checked = f.checked("checked");
    if (!f.valid || price === null) return invalid(f);
    const deal = await db.from("deals").select("product_id").eq("id", deal_id).maybeSingle();
    if (deal.error) return explain(deal.error);
    if (!deal.data) return failed("El chollo no existe.");
    const now = new Date().toISOString();
    const { error } = await db.from("deal_prices").insert({
      deal_id,
      product_id: deal.data.product_id,
      price,
      previous_price,
      reference,
      observed_at: now,
      source: checked ? "manual_verified" : "source_document",
      verified_at: checked ? now : null,
    });
    return error ? explain(error) : { ok: true, message: checked ? "Precio anotado como comprobado." : "Precio anotado sin verificar." };
  });
}

// ---------- Categorías ----------

export async function updateCategory(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const values = {
      name: f.text("name", { max: 60, isPublic: true }),
      description: f.optional("description", { max: 200, isPublic: true }),
      sort_order: f.integer("sort_order", { min: 0, max: 999 }),
      is_active: f.checked("is_active"),
    };
    if (!f.valid) return invalid(f);
    return written(await db.from("categories").update(values).eq("id", f.raw("id")).eq("updated_at", f.raw("updated_at")).select("id"), "Categoría guardada.");
  });
}

export async function createCategory(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const name = f.text("name", { max: 60, isPublic: true });
    const id = slugify(name);
    if (name && !id) f.fail("name", "Tiene que llevar alguna letra o número");
    const description = f.optional("description", { max: 200, isPublic: true });
    const sort_order = f.integer("sort_order", { min: 0, max: 999 });
    if (!f.valid) return invalid(f);
    const { error } = await db.from("categories").insert({ id, name, description, sort_order, is_active: false });
    if (error?.code === "23505") return failed("Ya existe una categoría con ese nombre.");
    return error ? explain(error) : { ok: true, message: "Categoría creada, todavía oculta." };
  });
}

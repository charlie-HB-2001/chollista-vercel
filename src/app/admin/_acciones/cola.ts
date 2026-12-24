"use server";

import { redirect } from "next/navigation";
import { categoryIds, explain, failed, invalid, run } from "@/lib/admin/action";
import { readDeal, type ActionState } from "@/lib/admin/forms";
import { resolveShortLinks } from "@/lib/telegram/short-links";

type Prev = ActionState | null;

/** Crea el chollo y saca el mensaje de la cola en una sola operación de la base de datos. */
export async function approvePost(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const revision = f.integer("revision", { min: 1, max: 1_000_000 });
    const productId = f.id("product_id");
    const deal = readDeal(f, await categoryIds(db));
    const publish = f.oneOf("intent", ["publish", "draft"]) === "publish";
    if (deal.valid_until && Date.parse(deal.valid_until) <= Date.now()) f.fail("valid_until", "Ya ha pasado");
    if (!f.valid) return invalid(f);
    const { error } = await db.rpc("approve_source_post", {
      p_id: id,
      p_revision: revision,
      p_product_id: productId,
      p_category_id: deal.category_id,
      p_headline: deal.headline,
      p_summary: deal.summary,
      p_valid_until: deal.valid_until,
      p_publish: publish,
    });
    return error ? explain(error) : { ok: true, message: publish ? "Aprobado: el chollo está publicado en la web." : "Aprobado: el chollo queda en pausa." };
  });
}

export async function dismissPost(_: Prev, form: FormData): Promise<ActionState> {
  return run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    const revision = f.integer("revision", { min: 1, max: 1_000_000 });
    const note = f.optional("note", { max: 200 });
    const removed = f.oneOf("intent", ["reject", "remove"]) === "remove";
    if (!f.valid) return Object.keys(f.errors).includes("note") ? invalid(f) : failed("Vuelve a abrir el mensaje.");
    const { error } = await db.rpc("dismiss_source_post", { p_id: id, p_revision: revision, p_removed: removed, p_note: note });
    return error ? explain(error) : { ok: true, message: removed ? "Mensaje y chollo retirados." : "Mensaje rechazado." };
  });
}

/** Pregunta a los acortadores a qué fichas llevan los enlaces del mensaje. No guarda nada: vuelve al mensaje con los ASIN. */
export async function findLinkedProducts(_: Prev, form: FormData): Promise<ActionState> {
  let target = "";
  const state = await run("editor", form, async ({ db }, f) => {
    const id = f.id("id");
    if (!f.valid) return failed("Vuelve a abrir el mensaje.");
    // Los enlaces se leen de la base de datos: el formulario no puede pedir que se abra otra dirección.
    const { data, error } = await db.from("source_posts").select("links").eq("id", id).maybeSingle();
    if (error) return explain(error);
    const asins = await resolveShortLinks(data?.links ?? []);
    if (asins.length === 0) return failed("No se ha podido averiguar. Puede que no lleve a una ficha de Amazon España: búscala a mano.");
    target = `/admin/revision/${id}?asin=${asins.join(",")}`;
    return { ok: true, message: "" };
  });
  if (target) redirect(target);
  return state;
}

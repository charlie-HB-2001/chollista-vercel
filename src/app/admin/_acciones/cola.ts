"use server";

import { categoryIds, explain, failed, invalid, run } from "@/lib/admin/action";
import { readDeal, type ActionState } from "@/lib/admin/forms";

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
    return error ? explain(error) : { ok: true, message: publish ? "Aprobado: el chollo está publicado en la base de datos." : "Aprobado: el chollo queda en pausa." };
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

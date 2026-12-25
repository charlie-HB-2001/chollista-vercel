"use server";

import { amazonProductUrl, associateTag } from "@/lib/amazon";
import { explain, failed, invalid, run, written } from "@/lib/admin/action";
import type { ActionState, FormReader } from "@/lib/admin/forms";
import { botMemory, delivery } from "@/lib/telegram/alert-deps";
import { TEST_TEXT, deliver, forgetAlertState } from "@/lib/telegram/alerts";
import { connectBot, disconnectBot } from "@/lib/telegram/bot";

type Prev = ActionState | null;

// ---------- Creadores y canales ----------

const readCreator = (f: FormReader) => {
  const contact_email = f.optional("contact_email", { max: 200 });
  if (contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact_email)) f.fail("contact_email", "Correo no válido");
  return {
    name: f.text("name", { max: 120 }),
    contact_email,
    agreement_reference: f.optional("agreement_reference", { max: 200 }),
    can_republish_text: f.checked("can_republish_text"),
    can_republish_images: f.checked("can_republish_images"),
  };
};

export async function createCreator(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const values = readCreator(f);
    if (!f.valid) return invalid(f);
    const { error } = await db.from("creators").insert(values);
    return error ? explain(error) : { ok: true, message: "Creador añadido." };
  });
}

export async function updateCreator(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const id = f.id("id");
    const values = readCreator(f);
    if (!f.valid) return invalid(f);
    return written(await db.from("creators").update(values).eq("id", id).select("id"), "Creador guardado.");
  });
}

export async function createSource(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const channel_name = f.text("channel_name", { max: 255 });
    const external_chat_id = f.integer("external_chat_id", { min: -9_999_999_999_999, max: -1 });
    if (!f.valid) return invalid(f);
    const { error } = await db.from("sources").insert({ channel_name, external_chat_id });
    if (error?.code === "23505") return failed("Ese canal ya está registrado.");
    return error ? explain(error) : { ok: true, message: "Canal registrado, sin autorizar." };
  });
}

/** Autorizar un canal exige un creador con su permiso escrito identificado. Un grupo es propio y no lo necesita. */
export async function updateSource(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const id = f.id("id");
    const status = f.oneOf("status", ["pending", "active", "paused", "revoked"]);
    const creator_id = f.raw("creator_id") ? f.id("creator_id") : null;
    const auto_publish = f.checked("auto_publish");
    const replies = f.checked("replies");
    if (!f.valid) return invalid(f);
    const source = await db.from("sources").select("status, authorized_at, creator_id, kind").eq("id", id).maybeSingle();
    if (source.error) return explain(source.error);
    if (!source.data) return failed("El canal no existe.");
    let authorized_at = source.data.authorized_at;
    if (source.data.kind === "group") {
      if (status === "active" && source.data.status !== "active") authorized_at = new Date().toISOString();
      return written(await db.from("sources").update({ status, authorized_at }).eq("id", id).select("id"), "Grupo guardado.");
    }
    if (status === "active" && !creator_id) f.fail("creator_id", "Un canal autorizado necesita su creador");
    if (!f.valid) return invalid(f);
    if (status === "active") {
      const creator = await db.from("creators").select("agreement_reference").eq("id", creator_id!).maybeSingle();
      if (creator.error) return explain(creator.error);
      if (!creator.data?.agreement_reference) return failed("Anota antes en el creador la referencia de su permiso escrito.");
      // Autorizar de nuevo, o a otro creador, es una autorización nueva.
      if (!authorized_at || source.data.status === "revoked" || source.data.creator_id !== creator_id) authorized_at = new Date().toISOString();
    }
    return written(await db.from("sources").update({ status, creator_id, authorized_at, auto_publish, replies }).eq("id", id).select("id"), "Canal guardado.");
  });
}

// ---------- Bot de Telegram ----------

export async function setBotConnection(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async (_panel, f) => {
    const connect = f.oneOf("intent", ["connect", "disconnect"]) === "connect";
    if (!f.valid) return invalid(f);
    const result = await (connect ? connectBot() : disconnectBot());
    if (!result.ok) return failed(`${result.description}.`);
    return { ok: true, message: connect ? "Bot conectado. Solo se aceptan mensajes de los canales y grupos autorizados." : "Bot desconectado. No llegará ningún mensaje." };
  });
}

/** Avisos privados de averías a quien administra los grupos. */
export async function setBotAlerts(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const intent = f.oneOf("intent", ["on", "off", "test"]);
    if (!f.valid) return invalid(f);
    if (intent === "test") {
      const groups = await db.from("sources").select("external_chat_id").eq("platform", "telegram").eq("kind", "group").eq("status", "active");
      if (groups.error) return explain(groups.error);
      if (groups.data.length === 0) return failed("No hay ningún grupo autorizado.");
      const received = await deliver(groups.data.map((g) => g.external_chat_id), TEST_TEXT, delivery);
      if (received === 0) return failed("No le ha llegado a nadie. Quien administra el grupo tiene que abrir el chat del bot en Telegram y pulsar «Iniciar».");
      return { ok: true, message: received === 1 ? "Enviado a una persona." : `Enviado a ${received} personas.` };
    }
    const saved = written(await db.from("bot_alerts").upsert({ id: true, enabled: intent === "on" }).select("id"), intent === "on" ? "Avisos activados." : "Avisos desactivados.");
    if (saved.ok) await forgetAlertState(botMemory());
    return saved;
  });
}

// ---------- Enlaces de afiliado ----------

/** La dirección se construye con el ASIN y la etiqueta de la web: no se puede escribir otra. */
export async function registerLink(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const product_id = f.id("product_id");
    if (!f.valid) return invalid(f);
    const associates_tag = associateTag();
    if (!associates_tag) return failed("La web no tiene etiqueta de afiliado configurada.");
    const product = await db.from("products").select("asin, link_status").eq("id", product_id).maybeSingle();
    if (product.error) return explain(product.error);
    if (!product.data || product.data.link_status === "pending_review") return failed("El enlace del producto está sin verificar.");
    const url = amazonProductUrl(product.data.asin, associates_tag);
    if (!url) return failed("El producto no tiene ASIN.");
    const { error } = await db.from("affiliate_links").insert({ product_id, associates_tag, url });
    if (error?.code === "23505") return failed("Este producto ya tiene un enlace activo con esa etiqueta.");
    return error ? explain(error) : { ok: true, message: "Enlace registrado." };
  });
}

export async function archiveLink(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db }, f) => {
    const id = f.id("id");
    if (!f.valid) return invalid(f);
    return written(await db.from("affiliate_links").update({ status: "archived" }).eq("id", id).select("id"), "Enlace archivado.");
  });
}

// ---------- Accesos ----------

export async function setRole(_: Prev, form: FormData): Promise<ActionState> {
  return run("owner", form, async ({ db, userId }, f) => {
    const auth_user_id = f.id("user_id");
    const role = f.oneOf("role", ["owner", "editor", "none"]);
    if (!f.valid) return invalid(f);
    if (auth_user_id === userId) return failed("No puedes cambiar tu propio acceso. Tiene que hacerlo otro propietario.");
    const table = db.from("admin_users");
    if (role === "none") return written(await table.delete().eq("auth_user_id", auth_user_id).select("id"), "Acceso retirado.");
    return written(await table.upsert({ auth_user_id, role }, { onConflict: "auth_user_id" }).select("id"), role === "owner" ? "Ahora es propietario." : "Ahora es editor.");
  });
}

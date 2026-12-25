import { describe, expect, it } from "vitest";
import type { AmazonItem } from "@/lib/verification";
import { reviewPost, type ChannelSource } from "@/lib/telegram/review";
import { parseTelegramUpdate, type ChannelPost } from "@/lib/telegram/update";

// Avisos inventados con el formato de la documentación de Telegram. No proceden de un canal real.
const chat = { id: -1001234567890, type: "channel", title: "Canal" };
const url = "https://www.amazon.es/dp/B07XLML2YS";
const message = (extra: object = {}) => ({ message_id: 7, chat, date: 1797800000, text: url, entities: [{ type: "url", offset: 0, length: url.length }], ...extra });
const post = (extra: object = {}) => parseTelegramUpdate({ update_id: 1, channel_post: message(extra) }) as ChannelPost;

describe("lectura de avisos de Telegram", () => {
  it("lee una publicación y descarta la firma del autor", () => {
    const result = post({ author_signature: "Nombre Apellido" });
    expect(result).toEqual({ kind: "post", updateId: 1, chatId: chat.id, messageId: 7, sentAt: "2026-12-20T20:53:20.000Z", text: url, links: [url], forwarded: false });
  });

  it("en un canal, contestar a la pregunta del bot da nombre al producto", () => {
    const answer = (text: string) => post({ text, entities: undefined, reply_to_message: { text: "¿Qué producto es? (ref. B07XLML2YS)" } }).links;
    expect(answer("Botella azul")).toEqual(["https://www.amazon.es/Botella-azul/dp/B07XLML2YS"]);
    expect(answer("¿Cuál?")).toEqual(["https://www.amazon.es/dp/B07XLML2YS"]);
    expect(post({ text: "Hola", entities: undefined, reply_to_message: { text: "Otra cosa" } }).links).toEqual([]);
  });

  it("usa la fecha de edición en las ediciones", () => {
    const result = parseTelegramUpdate({ update_id: 2, edited_channel_post: message({ edit_date: 1797800060 }) });
    expect(result).toMatchObject({ kind: "edit", messageId: 7, sentAt: "2026-12-20T20:54:20.000Z" });
  });

  it("encuentra enlaces tras emojis, en textos enlazados, en pies de foto y en botones", () => {
    expect(post({ text: `🔥🔥 ${url}`, entities: [{ type: "url", offset: 5, length: url.length }] }).links).toEqual([url]);
    expect(post({ text: "Ver", entities: [{ type: "text_link", offset: 0, length: 3, url }] }).links).toEqual([url]);
    expect(post({ text: undefined, entities: undefined, caption: "amazon.es/dp/B07XLML2YS", caption_entities: [{ type: "url", offset: 0, length: 23 }] }).links).toEqual(["https://amazon.es/dp/B07XLML2YS"]);
    expect(post({ text: "Hola", entities: [], reply_markup: { inline_keyboard: [[{ text: "Ver", url }]] } }).links).toEqual([url]);
  });

  it("quita el carácter nulo, que la base de datos no admite, sin descolocar los enlaces", () => {
    const result = post({ text: `a\0b ${url}`, entities: [{ type: "url", offset: 4, length: url.length }, { type: "text_link", url: `${url}\0` }] });
    expect(result.text).toBe(`ab ${url}`);
    expect(result.links).toEqual([url]);
  });

  it("limita el texto y el número de enlaces", () => {
    const entities = Array.from({ length: 50 }, (_, i) => ({ type: "text_link", url: `https://a.es/${i}` }));
    const result = post({ text: "a".repeat(10_000), entities });
    expect(result.text).toHaveLength(4096);
    expect(result.links).toHaveLength(20);
  });

  it("detecta si el bot entra o sale de un canal", () => {
    const member = (status: string) => parseTelegramUpdate({ update_id: 3, my_chat_member: { chat, new_chat_member: { status } } });
    expect(member("administrator")).toMatchObject({ kind: "membership", isMember: true });
    expect(member("kicked")).toMatchObject({ kind: "membership", isMember: false });
  });

  it("ignora chats privados, publicaciones que no son de un canal y datos mal formados", () => {
    const ignored = [
      null, "texto", [], {}, { update_id: "1", channel_post: message() },
      { update_id: 1, message: message() },
      { update_id: 1, channel_post: message({ chat: { ...chat, type: "supergroup" } }) },
      { update_id: 1, channel_post: message({ message_id: "7" }) },
      { update_id: 1, channel_post: message({ date: 1e15 }) },
      { update_id: 1, edited_channel_post: message() },
    ];
    for (const update of ignored) expect(parseTelegramUpdate(update), JSON.stringify(update)).toEqual({ kind: "ignored" });
  });
});

describe("decisión sobre un mensaje", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  const source: ChannelSource = { status: "active", autoPublish: true };
  const product = { id: "p-tapo-c200", asin: "B07XLML2YS", status: "active", linkStatus: "verified" } as const;
  const item: AmazonItem = { title: "Tapo", price: 20, previousPrice: null, available: true, checkedAt: "2026-12-21T11:00:00Z" };
  const review = (p = post(), s: ChannelSource | null = source, products: Parameters<typeof reviewPost>[2] = [product], i: AmazonItem | undefined = item) => reviewPost(p, s, products, () => i, now);

  it("publica solo si se cumplen todas las condiciones", () => {
    expect(review()).toEqual({ action: "publish", asin: "B07XLML2YS", productId: "p-tapo-c200", reasons: [] });
  });

  it("descarta los canales sin autorización vigente", () => {
    for (const s of [null, { ...source, status: "pending" }, { ...source, status: "paused" }, { ...source, status: "revoked" }] as const) {
      expect(review(post(), s).action).toBe("discard");
    }
  });

  it("manda a revisión todo lo dudoso, con su motivo", () => {
    const withLinks = (...links: string[]) => ({ ...post(), links });
    expect(review(post(), { ...source, autoPublish: false }).reasons).toEqual(["canal_con_revision_manual"]);
    expect(review(post({ forward_origin: { type: "channel" } })).reasons).toEqual(["mensaje_reenviado"]);
    expect(review(withLinks()).reasons).toEqual(["sin_enlace"]);
    expect(review(withLinks("https://amzn.to/abc")).reasons).toEqual(["enlace_no_reconocido"]);
    expect(review(withLinks(url, "https://www.amazon.es/dp/B0CPMDY8GL"))).toMatchObject({ asin: null, reasons: ["varios_productos"] });
    expect(review(post(), source, []).reasons).toEqual(["producto_nuevo"]);
    expect(review(post(), source, [{ ...product, status: "archived" }]).reasons).toEqual(["producto_no_activo"]);
    expect(review(post(), source, [{ ...product, linkStatus: "resolved" }]).reasons).toEqual(["producto_sin_verificar"]);
  });

  it("no publica sin un precio reciente de Amazon", () => {
    const old = { ...item, checkedAt: "2026-12-20T11:00:00Z" };
    expect(reviewPost(post(), source, [product], () => undefined, now).reasons).toEqual(["sin_precio_de_amazon"]);
    for (const i of [old, { ...item, available: false }, { ...item, price: null }]) expect(review(post(), source, [product], i).reasons).toEqual(["sin_precio_de_amazon"]);
  });
});

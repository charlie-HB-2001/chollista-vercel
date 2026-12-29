import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupProduct } from "@/lib/telegram/group";
import { visibleSpans } from "@/lib/telegram/link-text";
import { processPending } from "@/lib/telegram/process";
import type { ChannelResult, ClaimedPost, Queue, SeveralResult } from "@/lib/telegram/queue";
import { parseTelegramUpdate } from "@/lib/telegram/update";
import { receiveUpdate } from "@/lib/telegram/webhook";

vi.mock("server-only", () => ({}));

// Avisos y claves inventados. Nada de esto sale a la red.
const SECRET = "clave-inventada-para-las-pruebas-0123456789";
const url = "https://www.amazon.es/dp/B07XLML2YS";
const channelPost = { message_id: 7, chat: { id: -100123, type: "channel", title: "Canal" }, date: 1797800000, text: url, entities: [{ type: "url", offset: 0, length: url.length }] };

const channelResult = (outcome: ChannelResult["outcome"]): ChannelResult => ({ outcome, slug: "botella-b07xlml2ys", name: "Botella", replyTo: { chatId: -100123, messageId: 7 } });

function fakeQueue(extra: Partial<Queue> = {}) {
  return {
    check: vi.fn(async () => {}),
    membership: vi.fn(async () => "pending"),
    ingest: vi.fn(async () => "recorded" as const),
    claim: vi.fn(async () => [] as ClaimedPost[]),
    products: vi.fn(async () => []),
    sendToReview: vi.fn(async () => {}),
    retry: vi.fn(async () => {}),
    skip: vi.fn(async () => {}),
    publishChannelProduct: vi.fn(async (): Promise<ChannelResult> => channelResult("published")),
    publishChannelProducts: vi.fn(async (_: ClaimedPost, products: GroupProduct[]): Promise<SeveralResult> => ({
      outcome: "done",
      items: products.map((p) => ({ asin: p.asin, outcome: p.name ? "published" : "needs_name", slug: p.slug, name: p.name })),
      replyTo: { chatId: -100123, messageId: 7 },
    })),
    logError: vi.fn(async () => {}),
    logActivity: vi.fn(async () => {}),
    alertState: vi.fn(async () => ({ enabled: false, groupIds: [], stuck: 0, unknownLinks: 0 })),
    claimAlert: vi.fn(async () => false),
    reportUnknownLink: vi.fn(async () => {}),
    dueDigests: vi.fn(async () => []),
    claimDigest: vi.fn(async () => false),
    moveGroup: vi.fn(async () => {}),
    groupIsActive: vi.fn(async () => true),
    correctGroupProduct: vi.fn(async () => ({ outcome: "retired" as const, name: "Botella" })),
    takeLimited: async () => [],
    publishGroupProduct: vi.fn(async () => ({ outcome: "duplicate" as const, slug: null, name: null })),
    publishGroupOffer: vi.fn(async () => ({ outcome: "duplicate" as const, slug: null, name: null })),
    ...extra,
  };
}

function send(body: unknown, { queue = fakeQueue() as Queue, secret = SECRET as string | null, headers = {} as Record<string, string>, isMember = async (): Promise<boolean | null> => false } = {}) {
  const onPending = vi.fn();
  const onRetired = vi.fn();
  const onReceived = vi.fn();
  const reply = vi.fn(async () => {});
  const onPublished = vi.fn();
  const request = new Request("https://ejemplo.test/api/telegram", {
    method: "POST",
    headers: { ...(secret === null ? {} : { "X-Telegram-Bot-Api-Secret-Token": secret }), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return receiveUpdate(request, { secret: SECRET, queue: () => queue, onPending, onReceived, onRetired, onPublished, reply, botId: 99, catalog: async () => [], username: async () => "Chollista_Bot", isAdmin: async () => true, isMember }).then((r) => ({ status: r.status, onPending, onReceived, onRetired, onPublished, reply, queue }));
}

describe("entrada de avisos de Telegram", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it("rechaza sin tocar la base de datos lo que no trae la clave", async () => {
    for (const secret of [null, "", "otra", `${SECRET}x`]) {
      const { status, queue } = await send({ update_id: 1, channel_post: channelPost }, { secret });
      expect(status).toBe(401);
      expect(queue.ingest).not.toHaveBeenCalled();
    }
  });

  it("anota lo que llega de un grupo autorizado, y nada de los demás", async () => {
    const message = { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 5, is_bot: false }, text: "/ultimos", entities: [{ type: "bot_command", offset: 0, length: 8 }] };
    expect((await send({ update_id: 1, message })).onReceived).toHaveBeenCalledExactlyOnceWith("Ha llegado al grupo: la orden /ultimos");
    expect((await send({ update_id: 1, message }, { queue: fakeQueue({ groupIsActive: vi.fn(async () => false) }) })).onReceived).not.toHaveBeenCalled();
    const chat = await send({ update_id: 1, message: { ...message, text: "hola", entities: [] } });
    expect(chat.onReceived).not.toHaveBeenCalled();
    expect(chat.queue.groupIsActive).not.toHaveBeenCalled();
  });

  it("pregunta una sola vez por mensaje si el grupo está autorizado", async () => {
    const message = { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 5, is_bot: false }, text: "https://www.amazon.es/dp/B0B1234567", entities: [{ type: "url", offset: 0, length: 35 }] };
    const { queue } = await send({ update_id: 1, message });
    expect(queue.publishGroupProduct).toHaveBeenCalled();
    expect(queue.groupIsActive).toHaveBeenCalledExactlyOnceWith(-5);
  });

  it("rechaza cuerpos enormes o que no son JSON", async () => {
    expect((await send("a".repeat(256 * 1024 + 1))).status).toBe(413);
    expect((await send("{")).status).toBe(400);
  });

  it("guarda una publicación y pide analizarla", async () => {
    const r = await send({ update_id: 1, channel_post: channelPost });
    expect(r.status).toBe(200);
    expect(r.queue.ingest).toHaveBeenCalledWith(expect.objectContaining({ kind: "post", chatId: -100123, messageId: 7, links: [url] }));
    expect(r.onPending).toHaveBeenCalledOnce();
    expect(r.onRetired).not.toHaveBeenCalled();
  });

  it("no analiza nada de un canal sin autorizar", async () => {
    const r = await send({ update_id: 1, channel_post: channelPost }, { queue: fakeQueue({ ingest: async () => "unauthorized" }) });
    expect(r.status).toBe(200);
    expect(r.onPending).not.toHaveBeenCalled();
  });

  it("actualiza la web cuando una edición puede haber retirado un chollo", async () => {
    const r = await send({ update_id: 2, edited_channel_post: { ...channelPost, edit_date: 1797800060 } }, { queue: fakeQueue({ ingest: async () => "updated" }) });
    expect(r.onRetired).toHaveBeenCalledOnce();
  });

  it("apunta la entrada del bot en un canal, e ignora chats privados y fotos sin texto", async () => {
    const member = await send({ update_id: 3, my_chat_member: { chat: channelPost.chat, new_chat_member: { status: "administrator" } } });
    expect(member.queue.membership).toHaveBeenCalledOnce();
    for (const body of [{ update_id: 4, message: channelPost }, { update_id: 5, channel_post: { ...channelPost, text: undefined, entities: undefined } }]) {
      const r = await send(body);
      expect(r.status).toBe(200);
      expect(r.queue.ingest).not.toHaveBeenCalled();
    }
  });

  it("pide a Telegram que lo repita solo si no se ha podido guardar", async () => {
    const r = await send({ update_id: 1, channel_post: channelPost }, { queue: fakeQueue({ ingest: async () => { throw new Error("sin conexión"); } }) });
    expect(r.status).toBe(500);
    expect(r.onPending).not.toHaveBeenCalled();
  });
});

describe("mensajes de un grupo", () => {
  const groupChat = { id: -500, type: "supergroup", title: "Grupo" };
  const message = { ...channelPost, chat: groupChat, from: { id: 5, is_bot: false, first_name: "Ana" } };

  it("publica el producto, actualiza la web y contesta, sin pasar por la cola", async () => {
    const publishGroupProduct = vi.fn(async () => ({ outcome: "published" as const, slug: "x-b07xlml2ys", name: "Botella térmica" }));
    const r = await send({ update_id: 9, message }, { queue: fakeQueue({ publishGroupProduct }) });
    expect(r.status).toBe(200);
    expect(JSON.stringify(publishGroupProduct.mock.calls)).not.toContain("Ana");
    expect(r.onPublished).toHaveBeenCalledOnce();
    expect(r.reply).toHaveBeenCalledWith(expect.objectContaining({ chatId: -500, messageId: 7 }), expect.stringContaining("/producto/x-b07xlml2ys"));
    expect(r.queue.ingest).not.toHaveBeenCalled();
  });

  describe("un enlace en privado", () => {
    const priv = (text: string) => ({ update_id: 12, message: { message_id: 8, chat: { id: 5, type: "private" }, from: { id: 5, is_bot: false }, date: 1, text, entities: [{ type: "url", offset: text.indexOf("http"), length: text.length - text.indexOf("http") }] } });
    const groups = (extra: Partial<Queue> = {}) => fakeQueue({ alertState: async () => ({ enabled: false, groupIds: [-400, -500], stuck: 0, unknownLinks: 0 }), ...extra });
    const inSecond = async (...[chatId]: number[]) => chatId === -500;

    it("se añade con la autorización del grupo en el que está la persona, y se le contesta a ella", async () => {
      const queue = groups({ publishGroupProduct: vi.fn(async () => ({ outcome: "published" as const, slug: "botella-b07xlml2ys", name: "Botella" })) });
      const r = await send(priv(`Botella de acero ${url}`), { queue, isMember: inSecond as never });
      expect(queue.publishGroupProduct).toHaveBeenCalledWith(expect.objectContaining({ chatId: -500, updateId: 12, messageId: 8 }), expect.objectContaining({ asin: "B07XLML2YS", name: "Botella de acero" }));
      expect(r.reply).toHaveBeenCalledOnce();
      expect(r.reply).toHaveBeenCalledWith(expect.objectContaining({ chatId: 5, messageId: 8 }), expect.stringContaining("Añadido a Chollista: Botella"), undefined);
      expect(r.onPublished).toHaveBeenCalledOnce();
    });

    it("no se añade si no está en el grupo, o si Telegram no lo dice", async () => {
      for (const answer of [false, null]) {
        const r = await send(priv(url), { queue: groups(), isMember: async () => answer });
        expect(r.queue.publishGroupProduct).not.toHaveBeenCalled();
        expect(r.reply).toHaveBeenCalledOnce();
        expect(r.reply).toHaveBeenCalledWith(expect.anything(), expect.stringContaining("todavía no está"), { noPreview: true });
      }
    });

    it("no se contesta dos veces a un aviso repetido, y si falla la base de datos Telegram lo repite", async () => {
      const again = await send(priv(url), { queue: groups(), isMember: async () => true });
      expect(again.status).toBe(200);
      expect(again.reply).not.toHaveBeenCalled();
      const broken = await send(priv(url), { queue: groups({ alertState: async () => { throw new Error("sin conexión"); } }), isMember: async () => true });
      expect(broken.status).toBe(500);
    });

    it("si no es de una tienda con la que trabajamos, se atiende como una consulta", async () => {
      const r = await send(priv("https://ejemplo.test/x"), { queue: groups(), isMember: async () => true });
      expect(r.reply).toHaveBeenCalledOnce();
      expect(r.queue.publishGroupProduct).not.toHaveBeenCalled();
    });
  });

  it("contesta a las órdenes solo en grupos autorizados, y en privado sin tocar la base de datos", async () => {
    const order = { ...message, text: "/buscar manta", entities: [] };
    const asked = await send({ update_id: 9, message: order });
    expect(asked.reply).toHaveBeenCalledWith(expect.objectContaining({ chatId: -500 }), expect.stringContaining("«manta»"), { noPreview: true });
    expect((await send({ update_id: 9, message: order }, { queue: fakeQueue({ groupIsActive: async () => false }) })).reply).not.toHaveBeenCalled();
    const direct = await send({ update_id: 9, message: { ...order, chat: { id: 5, type: "private" }, text: "manta" } }, { queue: fakeQueue({ groupIsActive: async () => { throw new Error("sin conexión"); } }) });
    expect(direct.status).toBe(200);
    expect(direct.reply).toHaveBeenCalledOnce();
    const fix = { ...order, text: "/quitar", reply_to_message: { from: { id: 99, is_bot: true }, text: "Añadido a Chollista: Botella\nhttps://ejemplo.test/producto/botella-b07xlml2ys" } };
    const removed = await send({ update_id: 9, message: fix });
    expect(removed.queue.correctGroupProduct).toHaveBeenCalledWith(-500, { slug: "botella-b07xlml2ys", name: null, categoryId: null, retire: true });
    expect(removed.onPublished).toHaveBeenCalledOnce();
    const paused = await send({ update_id: 9, message: fix }, { queue: fakeQueue({ groupIsActive: async () => false }) });
    expect(paused.reply).not.toHaveBeenCalled();
    expect(paused.queue.correctGroupProduct).not.toHaveBeenCalled();
    const edited = await send({ update_id: 9, edited_message: fix });
    expect(edited.queue.correctGroupProduct).not.toHaveBeenCalled();
    expect(edited.reply).not.toHaveBeenCalled();
    // Una orden con un enlace es un producto que añadir.
    const both = await send({ update_id: 9, message: { ...message, text: `/ayuda ${url}`, entities: [{ type: "url", offset: 7, length: url.length }] } });
    expect(both.queue.publishGroupProduct).toHaveBeenCalledOnce();
  });

  it("registra la entrada en un grupo y el cambio de número", async () => {
    const joined = await send({ update_id: 1, my_chat_member: { chat: groupChat, new_chat_member: { status: "administrator" } } });
    expect(joined.queue.membership).toHaveBeenCalledWith(expect.objectContaining({ isGroup: true, isMember: true }));
    const moved = await send({ update_id: 2, message: { message_id: 1, chat: { id: -4, type: "group" }, date: 1, migrate_to_chat_id: -1004 } });
    expect(moved.queue.moveGroup).toHaveBeenCalledWith({ kind: "move", from: -4, to: -1004 });
  });

  it("si la base de datos falla, no contesta y Telegram lo repite", async () => {
    const r = await send({ update_id: 9, message }, { queue: fakeQueue({ publishGroupProduct: async () => { throw new Error("sin conexión"); } }) });
    expect(r.status).toBe(500);
    expect(r.reply).not.toHaveBeenCalled();
  });
});

describe("análisis de los mensajes", () => {
  afterEach(() => vi.unstubAllGlobals());
  const claimed = (extra: Partial<ClaimedPost> = {}): ClaimedPost => ({ id: "a", revision: 1, autoPublish: false, text: url, links: [url], forwarded: false, ...extra });

  const named = "https://www.amazon.es/Botella-Termica-Acero/dp/B07XLML2YS";
  const auto = async (post: Partial<ClaimedPost>, extra: Partial<Queue> = {}) => {
    const queue = fakeQueue({ claim: async () => [claimed({ autoPublish: true, ...post })], ...extra });
    const reply = vi.fn(async () => {});
    const onPublished = vi.fn();
    await processPending(queue, { reply, onPublished });
    return { queue, reply, onPublished };
  };

  it("publica solo, igual con enlace largo que corto", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 301, headers: { location: `${named}?tag=otra-21` } })));
    for (const link of [named, "https://amzn.to/abc", "https://amzn.eu/d/abc"]) {
      const { queue, reply, onPublished } = await auto({ text: link, links: [link, "https://t.me/canal"] });
      expect(onPublished).toHaveBeenCalledBefore(reply);
      expect(reply, link).toHaveBeenCalledWith({ chatId: -100123, messageId: 7 }, expect.stringContaining("/producto/botella-b07xlml2ys"));
      expect(queue.publishChannelProduct).toHaveBeenCalledWith(expect.anything(), { asin: "B07XLML2YS", name: "Botella Termica Acero", slug: "botella-termica-acero-b07xlml2ys", categoryId: "cocina" });
      expect(queue.sendToReview).not.toHaveBeenCalled();
    }
  });

  it("si la dirección no trae nombre usa el del mensaje, también si es reenviado", async () => {
    const text = `🔥 CHOLLAZO 🔥\nFreidora de aire Cecotec por solo 39,99 €\n${url}`;
    expect((await auto({ text })).queue.publishChannelProduct).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ name: "Freidora de aire Cecotec" }));
    expect((await auto({ text, forwarded: true })).queue.publishChannelProduct).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ name: expect.stringMatching(/./) }));
  });

  it("descarta lo que no da nada que publicar y deja en la cola lo que se puede completar", async () => {
    expect((await auto({ links: [], text: "Buenos días" })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["sin_enlace"]);
    expect((await auto({ text: `AGOTADO ${url}` })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["oferta_terminada"]);
    expect((await auto({ text: `Vaper desechable ${url}` })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["tema_excluido"]);
    expect((await auto({ text: `Genérico Cepillo de limpieza eléctrico ${url}` })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["producto_sin_marca"]);
    expect((await auto({}, { publishChannelProduct: async () => channelResult("blocked") })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["producto_no_activo"]);
    const noName = await auto({}, { publishChannelProduct: async () => channelResult("needs_name") });
    expect(noName.queue.sendToReview).toHaveBeenCalledWith(expect.anything(), "B07XLML2YS", ["producto_sin_nombre"]);
    expect(noName.reply).toHaveBeenCalledWith(expect.anything(), expect.stringContaining("(ref. B07XLML2YS)"));
    expect((await auto({ text: named, links: [named] }, { publishChannelProduct: async () => ({ ...channelResult("published"), replyTo: null }) })).reply).not.toHaveBeenCalled();
    expect((await auto({ links: ["https://chollista-vercel.vercel.app/producto/x"] })).queue.skip).toHaveBeenCalledWith(expect.anything(), ["sin_enlace"]);
  });

  describe("varios productos en un mensaje de un canal", () => {
    const [one, two] = ["https://www.amazon.es/dp/B0CANAL001", "https://www.amazon.es/dp/B0CANAL002"];
    const names = (queue: ReturnType<typeof fakeQueue>) => vi.mocked(queue.publishChannelProducts).mock.calls[0][1].map((p) => [p.asin, p.name]);

    it("los publica todos con su nombre y contesta una sola vez", async () => {
      const text = `Chollos del día\nFreidora de aire Cecotec por 39,99 €\n${one}\nBáscula de cocina digital\n${two}`;
      const { queue, reply, onPublished } = await auto({ text, links: [one, two, "https://t.me/canal"] });
      expect(names(queue)).toEqual([["B0CANAL001", "Freidora de aire Cecotec"], ["B0CANAL002", "Báscula de cocina digital"]]);
      expect(onPublished).toHaveBeenCalledBefore(reply);
      expect(reply).toHaveBeenCalledOnce();
      expect(reply).toHaveBeenCalledWith({ chatId: -100123, messageId: 7 }, expect.stringMatching(/^Añadidos a Chollista:[^]*Freidora[^]*Báscula(?![^]*afiliado)/), { noPreview: true });
      expect(queue.sendToReview).not.toHaveBeenCalled();
      expect(queue.publishChannelProduct).not.toHaveBeenCalled();
    });

    it("si un enlace no se ve en el texto, no adivina de qué producto habla cada línea", async () => {
      const { queue, reply } = await auto({ text: `Freidora de aire Cecotec\n${one}\nBáscula de cocina digital aquí`, links: [one, "https://www.amazon.es/Bascula-Digital-Cocina/dp/B0CANAL002"] });
      expect(names(queue)).toEqual([["B0CANAL001", null], ["B0CANAL002", "Bascula Digital Cocina"]]);
      expect(queue.sendToReview).toHaveBeenCalledWith(expect.anything(), "B0CANAL001", ["producto_sin_nombre"]);
      expect(reply).toHaveBeenCalledWith(expect.anything(), expect.stringMatching(/\(ref\. B0CANAL001\)$/), { noPreview: true });
    });

    it("aparta los temas excluidos sin perder el resto", async () => {
      const text = `Vaper desechable\n${one}\nBáscula de cocina digital\n${two}`;
      expect(names((await auto({ text, links: [one, two] })).queue)).toEqual([["B0CANAL002", "Báscula de cocina digital"]]);
      const hidden = await auto({ text: "Vaper desechable y más cosas", links: [one, two] });
      expect(hidden.queue.skip).toHaveBeenCalledWith(expect.anything(), ["tema_excluido"]);
      expect(hidden.queue.publishChannelProducts).not.toHaveBeenCalled();
    });

    it("no contesta si no hay nada que enseñar", async () => {
      const item = (asin: string, outcome: "blocked") => ({ asin, outcome, slug: null, name: null });
      const result = (...items: SeveralResult["items"]) => ({ publishChannelProducts: async () => ({ outcome: "done" as const, items, replyTo: { chatId: -1, messageId: 7 } }) });
      const blocked = await auto({ text: "", links: [one, two] }, result(item("B0CANAL001", "blocked"), item("B0CANAL002", "blocked")));
      expect(blocked.queue.skip).toHaveBeenCalledWith(expect.anything(), ["producto_no_activo"]);
      expect(blocked.reply).not.toHaveBeenCalled();
      const changed = await auto({ text: "", links: [one, two] }, { publishChannelProducts: async () => ({ outcome: "outdated", items: [], replyTo: null }) });
      expect(changed.queue.skip).not.toHaveBeenCalled();
      expect(changed.queue.sendToReview).not.toHaveBeenCalled();
    });

    it("la respuesta cabe en un mensaje de Telegram aunque traiga veinte", async () => {
      const links = Array.from({ length: 20 }, (_, i) => `https://www.amazon.es/${"Cafetera-express-automatica-".repeat(4)}x/dp/B0CANAL0${10 + i}`);
      const { queue, reply } = await auto({ text: links.join("\n"), links });
      expect(names(queue)).toHaveLength(20);
      const [[, sent]] = reply.mock.calls as unknown as [[unknown, string]];
      expect(sent.length).toBeLessThan(4096);
    });

    it("encuentra cada enlace aunque uno sea el principio de otro", () => {
      const text = "amzn.to/abc y https://amzn.to/ab.";
      expect(visibleSpans(text, ["https://amzn.to/ab", "https://amzn.to/abc"])?.map((s) => text.slice(s.start, s.end))).toEqual(["https://amzn.to/ab", "amzn.to/abc"]);
      expect(visibleSpans(text, ["https://amzn.to/a"])).toBeNull();
    });

    it("al contestar a la pregunta con un nombre por línea, cada producto recibe el suyo", () => {
      const post = parseTelegramUpdate({ update_id: 1, channel_post: { message_id: 9, date: 1, chat: { id: -1, type: "channel" }, text: "1. Báscula de cocina\n2. Freidora de aire", reply_to_message: { text: "Me faltan (ref. B0CANAL001 B0CANAL002)" } } });
      expect(post).toMatchObject({ links: ["https://www.amazon.es/B%C3%A1scula-de-cocina/dp/B0CANAL001", "https://www.amazon.es/Freidora-de-aire/dp/B0CANAL002"] });
    });
  });

  it("si el canal exige revisión, el mensaje espera en la cola", async () => {
    const products = async () => [{ id: "p", asin: "B07XLML2YS", status: "active" as const, linkStatus: "verified" as const }];
    const queue = fakeQueue({ claim: async () => [claimed()], products });
    await processPending(queue, { reply: vi.fn(), onPublished: vi.fn() });
    expect(queue.sendToReview).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }), "B07XLML2YS", ["canal_con_revision_manual", "sin_precio_de_amazon"]);
    expect(queue.publishChannelProduct).not.toHaveBeenCalled();
  });

  it("averigua el producto de un enlace acortado y lo deja en revisión, sin cambiar el mensaje", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 301, headers: { location: `${url}?tag=otra-21` } })));
    const products = vi.fn(async () => [{ id: "p", asin: "B07XLML2YS", status: "active" as const, linkStatus: "verified" as const }]);
    const queue = fakeQueue({ claim: async () => [claimed({ links: ["https://amzn.to/abc"] })], products });
    await processPending(queue, { reply: vi.fn(), onPublished: vi.fn() });
    expect(products).toHaveBeenCalledWith(["B07XLML2YS"]);
    expect(queue.sendToReview).toHaveBeenCalledWith(expect.objectContaining({ links: ["https://amzn.to/abc"] }), "B07XLML2YS", ["canal_con_revision_manual", "sin_precio_de_amazon"]);
  });

  it("anota solo el servidor de un enlace que no entiende, una vez, y contesta aunque no se pueda anotar", async () => {
    const link = "https://www.amazon.raro.es/algo?quien=yo";
    const queue = fakeQueue({ reportUnknownLink: vi.fn(async () => Promise.reject(new Error("falta la 0009"))) });
    const r = await send({ update_id: 9, message: { message_id: 1, chat: { id: -5, type: "supergroup" }, from: { id: 9, is_bot: false }, text: `${link} ${link}2`, entities: [{ type: "url", offset: 0, length: link.length }, { type: "url", offset: link.length + 1, length: link.length + 1 }] } }, { queue });
    expect(queue.reportUnknownLink).toHaveBeenCalledExactlyOnceWith(-5, "www.amazon.raro.es");
    expect(r.reply).toHaveBeenCalledOnce();
    expect(r.status).toBe(200);
  });

  it("no adivina el producto si el acortador no responde", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("sin red"); }));
    const queue = fakeQueue({ claim: async () => [claimed({ links: ["https://amzn.to/abc"] })] });
    await processPending(queue, { reply: vi.fn(), onPublished: vi.fn() });
    expect(queue.products).not.toHaveBeenCalled();
    expect(queue.sendToReview).toHaveBeenCalledWith(expect.anything(), null, ["canal_con_revision_manual", "enlace_no_reconocido"]);
  });

  it("si uno falla lo deja para luego y sigue con los demás", async () => {
    const products = vi.fn().mockRejectedValueOnce(new Error("sin conexión")).mockResolvedValue([]);
    const queue = fakeQueue({ claim: async () => [claimed(), claimed({ id: "b" })], products });
    await processPending(queue, { reply: vi.fn(), onPublished: vi.fn() });
    expect(queue.retry).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }), "sin conexión");
    expect(queue.sendToReview).toHaveBeenCalledOnce();
  });
});

describe("conexión del bot", () => {
  const TOKEN = "123456789:clave-inventada-del-bot";
  const check = vi.fn(async () => {});
  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@/lib/telegram/queue", () => ({ openQueue: () => ({ check }) }));
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://ejemplo.test");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("AUTOMATION_DATABASE_URL", "postgresql://u:c@ejemplo.test:6543/postgres");
  });
  afterEach(() => {
    vi.doUnmock("@/lib/telegram/queue");
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("no se conecta si la base de datos no puede guardar los mensajes", async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true, result: {} }));
    vi.stubGlobal("fetch", fetchMock);
    check.mockRejectedValue(Object.assign(new Error("password authentication failed"), { code: "28P01" }));
    const { botStatus, connectBot } = await import("@/lib/telegram/bot");
    const result = await connectBot();
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await botStatus()).database).toMatch(/contraseña/);
    check.mockReset();
  });

  it("registra la dirección con la clave y solo los avisos que se usan", async () => {
    const fetchMock = vi.fn(async (...args: [string, RequestInit]) => Response.json({ ok: args.length > 0, result: true }));
    vi.stubGlobal("fetch", fetchMock);
    const { connectBot } = await import("@/lib/telegram/bot");
    expect(await connectBot()).toEqual({ ok: true, result: true });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({
      url: "https://ejemplo.test/api/telegram",
      secret_token: SECRET,
      allowed_updates: ["channel_post", "edited_channel_post", "my_chat_member", "message", "edited_message"],
      max_connections: 1,
    });
    // Después, las órdenes que Telegram sugiere al escribir «/».
    const orders = fetchMock.mock.calls.slice(1).map(([address, init]) => ({ method: address.split("/").at(-1), ...JSON.parse(init.body as string) }));
    expect(orders.map((o) => [o.method, o.scope.type])).toEqual([["setMyCommands", "all_group_chats"], ["setMyCommands", "all_private_chats"], ["setMyCommands", "all_chat_administrators"]]);
    expect(orders[0].commands).toContainEqual({ command: "buscar", description: expect.any(String) });
  });

  it("pide actualizar la conexión si a Telegram le faltan órdenes", async () => {
    const { botStatus } = await import("@/lib/telegram/bot");
    const telegram = (commands: string[]) =>
      vi.stubGlobal("fetch", vi.fn(async (address: string) => Response.json({ ok: true, result: address.endsWith("/getMyCommands") ? commands.map((command) => ({ command })) : address.endsWith("/getMe") ? { username: "Chollista_Bot" } : { url: "https://ejemplo.test/api/telegram", allowed_updates: ["channel_post", "edited_channel_post", "my_chat_member", "message", "edited_message"] } })));
    telegram([]);
    expect(await botStatus()).toMatchObject({ connected: true, outdated: true });
    telegram(["buscar", "chollos", "ultimos", "ayuda", "nombre", "categoria", "quitar"]);
    expect(await botStatus()).toMatchObject({ connected: true, outdated: false });
  });

  it("si Telegram pide esperar un poco, repite la respuesta una vez, también con muchos enlaces seguidos; con otro fallo, no", async () => {
    const { sendReply } = await import("@/lib/telegram/bot");
    const to = { chatId: -5, messageId: 7 };
    const fail = (status: number, extra: object = {}) => Response.json({ ok: false, description: "fallo", ...extra }, { status });
    const wait = (seconds: number) => fail(429, { parameters: { retry_after: seconds } });
    vi.useFakeTimers();
    try {
      for (const [replies, calls, problem] of [
        [[wait(2), Response.json({ ok: true, result: {} })], 2, null],
        [[wait(39), Response.json({ ok: true, result: {} })], 2, null],
        [[wait(2), wait(2)], 2, "fallo"],
        [[wait(60)], 1, "fallo"],
        [[fail(500)], 1, "fallo"],
      ] as const) {
        const queue = [...replies];
        const fetchMock = vi.fn(async () => queue.shift()!);
        vi.stubGlobal("fetch", fetchMock);
        const sent = sendReply(to, "Hola");
        await vi.advanceTimersByTimeAsync(40_000);
        expect(await sent).toBe(problem);
        expect(fetchMock).toHaveBeenCalledTimes(calls);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("no enseña la clave del bot cuando algo falla", async () => {
    const { botStatus } = await import("@/lib/telegram/bot");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error(`fallo en https://api.telegram.org/bot${TOKEN}/getMe`); }));
    expect(JSON.stringify(await botStatus())).not.toContain(TOKEN);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: false, description: `error con ${TOKEN}` }, { status: 400 })));
    expect(JSON.stringify(await botStatus())).not.toContain(TOKEN);
  });

  it("no acepta una clave de webhook corta y dice qué variable falta", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "corta");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    const { botStatus, connectBot } = await import("@/lib/telegram/bot");
    expect((await botStatus()).missing).toEqual(["TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"]);
    expect((await connectBot()).ok).toBe(false);
  });
});

import { describe, expect, it, vi } from "vitest";
import type { Memory } from "@/lib/telegram/alerts";
import { describeReceived, describeSent, MAX_NOTES, pendingNames, takeNotes } from "@/lib/telegram/journal";
import { noted } from "@/lib/telegram/replies";
import { parseTelegramUpdate, type GroupMessage, type PrivateMessage } from "@/lib/telegram/update";

const read = (text: string, extra: object = {}, key = "message") => {
  const command = /^\/\S+/.exec(text)?.[0];
  const entities = [...[...text.matchAll(/https\S+/g)].map((m) => ({ type: "url", offset: m.index, length: m[0].length })), ...(command ? [{ type: "bot_command", offset: 0, length: command.length }] : [])];
  return parseTelegramUpdate({ update_id: 1, [key]: { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 1234567, is_bot: false }, text, entities, ...extra } }, 99) as GroupMessage | PrivateMessage;
};
const priv = { chat: { id: 1234567, type: "private" } };

describe("anotaciones de lo que hace el bot", () => {
  it.each([
    ["https://www.amazon.es/dp/B07XLML2YS", {}, "Ha llegado al grupo: un enlace"],
    ["https://a.co/1 https://a.co/2", {}, "Ha llegado al grupo: 2 enlaces"],
    ["/buscar regalo para Marta", {}, "Ha llegado al grupo: la orden /buscar"],
    ["/marta te quiero", {}, "Ha llegado al grupo: otra orden"],
    ["hola a todos", {}, null],
    ["Tetera de cristal", { reply_to_message: { from: { id: 99 }, text: noted("B07XLML2YS") } }, "Ha llegado al grupo: una respuesta al bot"],
    ["regalo para Marta", priv, "Ha llegado en privado: un texto"],
  ])("dice qué ha llegado sin copiarlo: %s", (text, extra, expected) => {
    expect(describeReceived(read(text, extra))).toBe(expected);
  });

  it("señala los mensajes editados", () => {
    expect(describeReceived(read("https://a.co/1", {}, "edited_message"))).toBe("Ha llegado al grupo: un enlace (mensaje editado)");
  });

  it("de la respuesta guarda la primera línea, sin lo que alguien ha buscado", () => {
    expect(describeSent(-5, "Ya está en Chollista: Tetera de cristal\nhttps://x")).toBe("Contestado en Telegram: Ya está en Chollista: Tetera de cristal");
    expect(describeSent(5, "No tenemos nada con «regalo» para Marta». Si lo encuentras")).toBe("Contestado en privado: No tenemos nada con «…». Si lo encuentras");
    expect(describeSent(5, "Lo tenemos en Chollista: Tetera de cristal\nhttps://x")).toBe("Contestado en privado: Lo tenemos en Chollista");
    expect(describeSent(-5, "a".repeat(900)).length).toBeLessThan(200);
  });

  it("anota siempre, y una sola vez, los productos que esperan un nombre", () => {
    expect(describeSent(-5, noted("B07XLML2YS")).match(/B07XLML2YS/g)).toHaveLength(1);
    expect(describeSent(-5, "Añadido a Chollista:\n• Tetera\n\nApuntados 2 productos. (ref. B07XLML2YS B0CPMDY8GL)")).toBe("Contestado en Telegram: Añadido a Chollista: (ref. B07XLML2YS B0CPMDY8GL)");
    const many = Array.from({ length: 10 }, (_, i) => `B0VARIOS0${i}`).join(" ");
    expect(describeSent(-5, `${"a".repeat(100)} (ref. ${many})`)).toContain(`(ref. ${many})`);
    expect(pendingNames(noted("B07XLML2YS"))).toBe(" (ref. B07XLML2YS)");
    expect(pendingNames("Añadido a Chollista: Tetera")).toBe("");
  });

  it("el chat privado tiene un máximo diario, y un fallo al anotar no molesta", async () => {
    const kept = new Map<string, unknown>();
    const memory: Memory = { get: async (k) => kept.get(k) ?? null, set: async (k, v) => void kept.set(k, v), delete: async (k) => void kept.delete(k) };
    const write = vi.fn(async () => Promise.reject(new Error("sin conexión")));
    const now = new Date("2026-12-26T10:00:00Z");
    for (let i = 0; i < MAX_NOTES + 5; i++) await takeNotes(["Ha llegado en privado: un texto"], memory, write, now);
    expect(write).toHaveBeenCalledTimes(MAX_NOTES);
    await takeNotes([describeSent(5, noted("B07XLML2YS"))], memory, write, now);
    expect(write).toHaveBeenLastCalledWith(expect.stringContaining("(ref. B07XLML2YS)"));
    write.mockClear();
    await takeNotes(["Ha llegado en privado: un texto"], memory, write, new Date("2026-12-27T10:00:00Z"));
    expect(write).toHaveBeenCalledOnce();
  });

  it("anota juntas las notas de un aviso, y de los grupos no deja ninguna fuera", async () => {
    const memory: Memory = { get: async () => MAX_NOTES - 1, set: async () => {}, delete: async () => {} };
    const write = vi.fn(async () => {});
    await takeNotes(["Ha llegado en privado: un texto", "Contestado en privado: Hola", "Ha llegado al grupo: un enlace", "Contestado en Telegram: Apuntado. (ref. B07XLML2YS)"], memory, write);
    expect(write).toHaveBeenCalledExactlyOnceWith("Ha llegado en privado: un texto", "Ha llegado al grupo: un enlace", "Contestado en Telegram: Apuntado. (ref. B07XLML2YS)");
    await takeNotes([], memory, write);
    expect(write).toHaveBeenCalledTimes(1);
  });
});

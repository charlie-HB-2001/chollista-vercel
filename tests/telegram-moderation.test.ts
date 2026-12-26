import { describe, expect, it, vi } from "vitest";
import { adminCommand, handleCorrection, type CorrectionResult, type ModerationDeps } from "@/lib/telegram/moderation";
import { productReply, sentPages, summaryReply } from "@/lib/telegram/replies";
import { parseTelegramUpdate, type GroupMessage } from "@/lib/telegram/update";

const one = productReply(true, "Nombre malo", "nombre-malo-b0corrige1");
const two = summaryReply({ added: [{ name: "Uno", slug: "uno-b0corrige1" }], existing: [{ name: "Dos", slug: "dos-b0corrige2" }], unnamed: [], problems: [] });

const message = (text: string, answered: string | null, extra: object = {}) =>
  parseTelegramUpdate({ update_id: 1, message: { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 5, is_bot: false, first_name: "Ana" }, text, ...(answered && { reply_to_message: { from: { id: 99, is_bot: true }, text: answered } }), ...extra } }, 99) as GroupMessage;

async function run(m: GroupMessage, { admin = true as boolean | null, correct = undefined as ModerationDeps["correct"] | undefined } = {}) {
  const deps = {
    isAdmin: vi.fn(async () => admin),
    correct: vi.fn<ModerationDeps["correct"]>(correct ?? (async (c): Promise<CorrectionResult> => ({ outcome: c.retire ? "retired" : "updated", name: c.name ?? "Nombre malo" }))),
    reply: vi.fn<ModerationDeps["reply"]>(async () => {}),
    onChanged: vi.fn(),
  };
  const command = await adminCommand(m.command, { username: async () => "Chollista_Bot" });
  await handleCorrection(m, command!, deps);
  return { ...deps, text: deps.reply.mock.calls[0]?.[1] ?? null };
}

describe("corregir desde el grupo", () => {
  it("un administrador cambia el nombre y, si hay pistas, la categoría", async () => {
    const r = await run(message("/nombre Freidora de aire Cecotec", one));
    expect(r.isAdmin).toHaveBeenCalledWith(-5, 5);
    expect(r.correct).toHaveBeenCalledWith({ slug: "nombre-malo-b0corrige1", name: "Freidora de aire Cecotec", categoryId: "cocina", retire: false });
    expect(r.onChanged).toHaveBeenCalledBefore(r.reply);
    expect(r.text).toMatch(/Nombre corregido: Freidora de aire Cecotec\n\S+\/producto\/nombre-malo-b0corrige1/);
    expect((await run(message("/nombre Cosa rarísima", one))).correct).toHaveBeenCalledWith(expect.objectContaining({ categoryId: null }));
  });

  it("lo quita, y dice cómo se deshace", async () => {
    const r = await run(message("/quitar@chollista_bot", one));
    expect(r.correct).toHaveBeenCalledWith({ slug: "nombre-malo-b0corrige1", name: null, categoryId: null, retire: true });
    expect(r.text).toMatch(/Quitado[\s\S]*panel/);
  });

  it("no lo permite a los demás, ni si no se puede comprobar", async () => {
    for (const [admin, text] of [[false, /Solo quien administra/], [null, /No he podido comprobar/]] as const) {
      const r = await run(message("/quitar", one), { admin });
      expect(r.text).toMatch(text);
      expect(r.correct).not.toHaveBeenCalled();
    }
    // Quien escribe en nombre de un canal no es administrador; quien lo hace en nombre del grupo, sí.
    const channel = await run(message("/quitar", one, { sender_chat: { id: -9, type: "channel" } }), { admin: false });
    expect(channel.correct).not.toHaveBeenCalled();
    expect(channel.isAdmin).not.toHaveBeenCalled();
    const anonymous = await run(message("/quitar", one, { sender_chat: { id: -5, type: "supergroup" } }), { admin: false });
    expect(anonymous.isAdmin).not.toHaveBeenCalled();
    expect(anonymous.correct).toHaveBeenCalledOnce();
  });

  it("con varios productos hay que decir cuál", async () => {
    expect((await run(message("/quitar", two))).text).toMatch(/2 productos/);
    expect((await run(message("/quitar 3", two))).correct).not.toHaveBeenCalled();
    expect((await run(message("/quitar 2", two))).correct).toHaveBeenCalledWith(expect.objectContaining({ slug: "dos-b0corrige2", name: null }));
    expect((await run(message("/nombre 1 Freidora de aire", two))).correct).toHaveBeenCalledWith(expect.objectContaining({ slug: "uno-b0corrige1", name: "Freidora de aire" }));
    // Con uno solo, el número es parte del nombre.
    expect((await run(message("/nombre 3 en 1 cargador rápido", one))).correct).toHaveBeenCalledWith(expect.objectContaining({ name: "3 en 1 cargador rápido" }));
  });

  it("cambia la categoría con su nombre o una parte clara", async () => {
    for (const [text, id] of [["cocina", "cocina"], ["Hogar", "limpieza-hogar"], ["niños", "ninos-familia"], ["Básicos de casa", "basicos-casa"], ["OTROS", "otros"], ["personal", "cuidado-personal"]]) {
      const r = await run(message(`/categoria ${text}`, one));
      expect(r.correct, text).toHaveBeenCalledWith({ slug: "nombre-malo-b0corrige1", name: null, categoryId: id, retire: false });
      expect(r.text).toMatch(/^Nombre malo está ahora en «/);
    }
    for (const text of ["", "deporte", "de"]) {
      const r = await run(message(`/categoria ${text}`, one));
      expect(r.correct).not.toHaveBeenCalled();
      expect(r.text).toMatch(/Hay: Tecnología, /);
    }
    expect((await run(message("/categoria 2 cocina", two))).correct).toHaveBeenCalledWith(expect.objectContaining({ slug: "dos-b0corrige2", categoryId: "cocina" }));
  });

  it("explica lo que falta", async () => {
    expect((await run(message("/quitar", null))).text).toMatch(/responder a mi mensaje/);
    expect((await run(message("/nombre", one))).text).toMatch(/Escribe el nombre/);
    expect((await run(message("/nombre Botella a 5 €", one))).text).toMatch(/no me vale/);
    expect((await run(message("/nombre Vaper de menta", one))).text).toMatch(/no lo publicamos/);
    const missing = await run(message("/quitar", one), { correct: async () => ({ outcome: "not_ours", name: null }) });
    expect(missing.text).toMatch(/Solo se puede cambiar en el panel/);
    expect(missing.onChanged).not.toHaveBeenCalled();
  });

  it("sin la migración dice que no está activada; con otro fallo, Telegram lo repite", async () => {
    const fail = (code: string) => run(message("/quitar", one), { correct: async () => { throw Object.assign(new Error("x"), { code }); } });
    expect((await fail("42883")).text).toMatch(/todavía no está activado/);
    await expect(fail("CONNECT_TIMEOUT")).rejects.toThrow();
  });

  it("solo sabe quién escribe si da una orden", () => {
    expect(message("hola", null).sender).toBeNull();
    expect(message("/quitar", null).sender).toBe(5);
    expect(JSON.stringify(message("/quitar", null))).not.toContain("Ana");
  });

  it("un nombre no puede hacerse pasar por la dirección de otra ficha", () => {
    expect(sentPages(productReply(true, "Lote https://x.es/producto/otro", "bueno-b0corrige1"))).toEqual(["bueno-b0corrige1"]);
    expect(sentPages(two)).toEqual(["uno-b0corrige1", "dos-b0corrige2"]);
  });
});

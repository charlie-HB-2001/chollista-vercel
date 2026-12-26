import { describe, expect, it, vi } from "vitest";
import type { Memory } from "@/lib/telegram/alerts";
import { MAX_PER_PERSON, personalAllowance, today } from "@/lib/telegram/allowance";
import { handleGroupMessage, type GroupDeps } from "@/lib/telegram/group";
import { parseTelegramUpdate, type GroupMessage } from "@/lib/telegram/update";

const NAMES = ["Botella", "Sarten", "Cafetera", "Lampara", "Mochila", "Manta", "Silla", "Mesa", "Espejo", "Reloj"];
const link = (n: number) => `https://www.amazon.es/${NAMES[n % 10]}-Acero-Inventado/dp/B0PERSON${String(n).padStart(2, "0")}`;
/** Mensaje con los productos de `from` a `from + count`. */
function message(from: number, count: number, extra: object = {}): GroupMessage {
  const urls = Array.from({ length: count }, (_, i) => link(from + i));
  const text = urls.join("\n");
  return parseTelegramUpdate({ update_id: from + 1, message: { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 1234567, is_bot: false }, text, entities: urls.map((u) => ({ type: "url", offset: text.indexOf(u), length: u.length })), ...extra } }, 99) as GroupMessage;
}

function setup({ admin = false as boolean | null, existing = [] as string[], full = false } = {}) {
  const kept = new Map<string, { value: unknown; seconds: number }>();
  const memory: Memory = { get: async (k) => kept.get(k)?.value ?? null, set: async (k, value, seconds) => void kept.set(k, { value, seconds }), delete: async (k) => void kept.delete(k) };
  const clock = { now: new Date("2026-12-25T20:00:00Z") };
  const isAdmin = vi.fn(async () => admin);
  const created: string[] = [];
  const allowance = personalAllowance(memory, "clave-inventada", isAdmin, () => clock.now);
  const send = async (m: GroupMessage) => {
    const reply = vi.fn<GroupDeps["reply"]>(async () => {});
    await handleGroupMessage(m, {
      allowance,
      active: async () => true,
      publish: async (_, p) => {
        if (existing.includes(p.asin)) return { outcome: "existing", slug: "ya-estaba", name: "Ya estaba" };
        if (!p.name) return { outcome: "needs_name", slug: null, name: null };
        if (full) return { outcome: "limit", slug: null, name: null };
        created.push(p.asin);
        return { outcome: "published", slug: p.slug, name: p.name };
      },
      reply,
      onPublished: () => {},
      onUnknown: async () => {},
    });
    return reply.mock.calls[0]?.[1] ?? "";
  };
  return { send, kept, clock, isAdmin, created };
}

describe("máximo de productos por persona", () => {
  it("corta al llegar, lo explica una vez y deja sitio a los demás", async () => {
    const s = setup();
    await s.send(message(0, 10));
    const text = await s.send(message(10, 10));
    expect(s.created).toHaveLength(MAX_PER_PERSON);
    expect(text).toContain("5 productos: hoy ya has llegado a 15 nuevos, el máximo por persona; prueba mañana");
    expect(text).not.toContain("nombre");
    expect(await s.send(message(30, 1))).toMatch(/^Hoy ya has añadido 15 productos nuevos, el máximo por persona/);
    expect(s.created).toHaveLength(MAX_PER_PERSON);
    await s.send(message(40, 1, { from: { id: 2, is_bot: false } }));
    expect(s.created).toHaveLength(MAX_PER_PERSON + 1);
  });

  it.each([
    ["el máximo por persona", false],
    ["el tope común", true],
  ])("no repite el aviso a quien sigue enviando enlaces: %s", async (_, full) => {
    const s = setup({ full });
    if (!full) for (const from of [0, 10]) await s.send(message(from, 10));
    expect(await s.send(message(30, 1))).toMatch(/^Hoy ya/);
    const [told] = [...s.kept.values()].slice(-1);
    expect(told.seconds).toBe(600);
    expect(await s.send(message(31, 1))).toBe("");
    // Quien responde a una pregunta del bot espera contestación, y otra persona no ha visto el aviso.
    expect(await s.send({ ...message(32, 1), links: [], linkTexts: [], text: "Tetera de cristal", replyToBot: "¿Qué producto es? (ref. B0PERSON32)" })).toMatch(/^Hoy ya/);
    if (full) expect(await s.send(message(33, 1, { from: { id: 2, is_bot: false } }))).toMatch(/^Hoy ya/);
  });

  it("editar un mensaje no gasta el aviso", async () => {
    const s = setup({ full: true });
    expect(await s.send({ ...message(30, 1), edited: true })).toBe("");
    expect(await s.send(message(31, 1))).toMatch(/^Hoy ya/);
  });

  it("sigue enseñando los que ya estaban, que no gastan", async () => {
    const s = setup({ existing: ["B0PERSON50"] });
    await s.send(message(50, 1));
    expect(s.kept.size).toBe(0);
    await s.send(message(0, 10));
    await s.send(message(10, 5));
    expect(await s.send(message(50, 1))).toContain("Lo tenemos en Chollista: Ya estaba");
  });

  it("no limita a quien administra, y solo lo pregunta al llegar al máximo", async () => {
    const s = setup({ admin: true });
    await s.send(message(0, 10));
    expect(s.isAdmin).not.toHaveBeenCalled();
    await s.send(message(10, 10));
    expect(s.isAdmin).toHaveBeenCalledExactlyOnceWith(-5, 1234567);
    expect(s.created).toHaveLength(20);
  });

  it("tampoco al propio grupo ni a su canal, pero sí a otros canales", async () => {
    expect(message(0, 1, { sender_chat: { id: -5 } }).person).toBeNull();
    expect(message(0, 1, { sender_chat: { id: -9 }, is_automatic_forward: true }).person).toBeNull();
    expect(message(0, 1, { sender_chat: { id: -9 } }).person).toBe(-9);
    const s = setup({ admin: true });
    for (const from of [0, 10]) await s.send(message(from, 10, { sender_chat: { id: -9 } }));
    expect(s.created).toHaveLength(MAX_PER_PERSON);
    expect(s.isAdmin).not.toHaveBeenCalled();
  });

  it("vuelve a empezar cada día y no deja rastro de quién es", async () => {
    const s = setup();
    await s.send(message(0, 10));
    await s.send(message(10, 10));
    const [[key, { seconds }]] = [...s.kept];
    expect(key).toMatch(/^persona-[0-9a-f]{32}$/);
    expect(JSON.stringify([...s.kept])).not.toContain("1234567");
    expect(seconds).toBe(3 * 3600);
    s.clock.now = new Date("2026-12-25T23:00:01Z");
    await s.send(message(60, 1));
    expect(s.created).toHaveLength(MAX_PER_PERSON + 1);
    expect(today(new Date("2026-07-01T22:30:00Z"))).toEqual({ day: "2026-07-02", seconds: 23.5 * 3600 });
  });
});

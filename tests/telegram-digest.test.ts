import { describe, expect, it, vi } from "vitest";
import type { BotProduct } from "@/lib/telegram/catalog";
import { digestText, MIN_NEW, sampleDigest, sendDigests, type DigestDeps } from "@/lib/telegram/digest";

// Productos inventados. Nada sale a la red.
const item = (n: number): BotProduct => ({ productId: `p-${n}`, asin: null, slug: `producto-${n}`, title: `Taza numero ${n}`, searchText: "", publishedAt: `2026-12-25T${String(n).padStart(2, "0")}:00:00Z`, dealSince: null });
const ITEMS = Array.from({ length: 10 }, (_, i) => item(i + 1));
const after = (hour: number) => new Date(`2026-12-25T${String(hour).padStart(2, "0")}:30:00Z`);

const fake = (extra: Partial<DigestDeps> = {}) => ({
  hour: () => 9,
  due: vi.fn(async () => [{ chatId: -5, since: after(0) }]),
  claim: vi.fn(async () => true),
  catalog: vi.fn(async () => ITEMS),
  send: vi.fn<DigestDeps["send"]>(async () => null),
  log: vi.fn(async () => {}),
  ...extra,
});

describe("resumen diario del grupo", () => {
  it("enseña lo más nuevo primero, dice cuánto queda y lleva la declaración de afiliado", async () => {
    const d = fake();
    await sendDigests(d);
    expect(d.claim).toHaveBeenCalledBefore(vi.mocked(d.send));
    const [[chatId, text]] = vi.mocked(d.send).mock.calls;
    expect(chatId).toBe(-5);
    expect(text).toMatch(/^#publicidad\n\nLo nuevo en Chollista:\n• Taza numero 10\n/);
    expect(text.match(/•/g)).toHaveLength(6);
    expect(text).toMatch(/Y 4 más en \S+\/favoritos/);
    expect(text).toContain("En calidad de Afiliado de Amazon");
  });

  it("no habla de precios, descuentos ni chollos, ni enlaza a Amazon", () => {
    for (const text of [digestText(ITEMS), sampleDigest(ITEMS)]) expect(text).not.toMatch(/€|%|precio|descuento|rebaja|chollos?\b|oferta|amazon\.es/i);
  });

  it("cuenta solo lo publicado desde el último y, si es poco, espera sin gastar el turno", async () => {
    const few = fake({ due: async () => [{ chatId: -5, since: after(10 - MIN_NEW + 1) }] });
    await sendDigests(few);
    expect(few.claim).not.toHaveBeenCalled();
    expect(few.send).not.toHaveBeenCalled();
    const enough = fake({ due: async () => [{ chatId: -5, since: after(10 - MIN_NEW) }] });
    await sendDigests(enough);
    expect(vi.mocked(enough.send).mock.calls[0][1].match(/•/g)).toHaveLength(MIN_NEW);
  });

  it("calla de noche, si otro lo ha enviado ya y si no le toca a nadie", async () => {
    const night = fake({ hour: () => 3 });
    await sendDigests(night);
    expect(night.due).not.toHaveBeenCalled();
    const taken = fake({ claim: vi.fn(async () => false) });
    await sendDigests(taken);
    expect(taken.send).not.toHaveBeenCalled();
    const nobody = fake({ due: vi.fn(async () => []) });
    await sendDigests(nobody);
    expect(nobody.catalog).not.toHaveBeenCalled();
  });

  it("un grupo que falla se anota y no impide los demás; sin la migración no pasa nada", async () => {
    const d = fake({ due: async () => [-5, -6].map((chatId) => ({ chatId, since: after(0) })), send: vi.fn(async (id: number) => (id === -5 ? "el bot no está en el grupo" : null)) });
    await sendDigests(d);
    expect(d.send).toHaveBeenCalledTimes(2);
    expect(d.log).toHaveBeenCalledExactlyOnceWith("El resumen diario no ha salido: el bot no está en el grupo");
    const missing = Object.assign(new Error("no existe"), { code: "42883" });
    await expect(sendDigests(fake({ due: async () => { throw missing; } }))).resolves.toBeUndefined();
    await expect(sendDigests(fake({ due: async () => { throw new Error("sin conexión"); } }))).rejects.toThrow("sin conexión");
  });
});

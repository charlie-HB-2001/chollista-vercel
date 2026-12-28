import { describe, expect, it, vi } from "vitest";
import { recoverLimited, type RecoverDeps } from "@/lib/telegram/recover";

// Mensajes inventados. La copia la firma el bot, como hace Telegram al reenviar.
const copy = (text: string) => ({ message_id: 900, chat: { id: -5, type: "supergroup" }, from: { id: 99, is_bot: true }, forward_origin: { type: "user" }, text, entities: [{ type: "url", offset: text.indexOf("https"), length: text.length - text.indexOf("https") }] });
const page = (n: number) => `https://www.amazon.es/dp/B0PERDIDO${n}`;

describe("mensajes que rechazó el límite diario", () => {
  it("los añade, contesta una sola vez y sigue si uno no se puede leer", async () => {
    const texts: Record<number, string | null> = { 1: `ZAPATILLAS BROOKS REVEL ${page(1)}`, 2: null, 3: `Quiero esto ${page(3)}`, 4: `Freidora de aire Cecotec ${page(4)}` };
    const deps = {
      take: async () => [1, 2, 3, 4].map((n) => ({ chatId: -5, messageId: n, updateId: 100 + n })),
      reread: async ({ messageId }) => (texts[messageId] ? copy(texts[messageId]) : null),
      publish: vi.fn<RecoverDeps["publish"]>(async (_, p) => (p.name ? { outcome: "published", slug: p.slug, name: p.name } : { outcome: "needs_name", slug: null, name: null })),
      onUnknown: async () => {},
      onPublished: vi.fn(),
      send: vi.fn<RecoverDeps["send"]>(async () => null),
      log: vi.fn(async () => {}),
    } satisfies RecoverDeps;
    await recoverLimited(deps);
    expect(deps.publish.mock.calls.map(([m]) => [m.updateId, m.messageId])).toEqual([[-101, 1], [-103, 3], [-104, 4]]);
    expect(deps.send).toHaveBeenCalledOnce();
    expect(deps.send.mock.calls[0][1]).toMatch(/Zapatillas Brooks Revel[\s\S]*Freidora de aire Cecotec/);
    expect(deps.log.mock.calls).toEqual([["Mensaje recuperado sin nombre (ref. B0PERDIDO3)"], ["No se han podido recuperar 1 mensajes que rechazó el límite diario"]]);
    expect(deps.onPublished).toHaveBeenCalled();
  });

  it("si no hay ninguno, no hace nada", async () => {
    const send = vi.fn();
    await recoverLimited({ take: async () => [], reread: vi.fn(), publish: vi.fn(), onUnknown: vi.fn(), onPublished: vi.fn(), send, log: vi.fn() });
    expect(send).not.toHaveBeenCalled();
  });
});

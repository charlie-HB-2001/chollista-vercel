import { describe, expect, it, vi } from "vitest";
import { checkBot, deliver, forgetAlertState, type AlertDeps, type AlertState, type Memory } from "@/lib/telegram/alerts";

const memory = (): Memory => {
  const kept = new Map<string, unknown>();
  return { get: async (k) => kept.get(k) ?? null, set: async (k, v) => void kept.set(k, v), delete: async (k) => void kept.delete(k) };
};
const fine: AlertState = { enabled: true, groupIds: [-5], stuck: 0, unknownLinks: 0 };
const fake = (state: Partial<AlertState> = {}, extra: Partial<AlertDeps> = {}) => ({
  memory: memory(),
  state: vi.fn<AlertDeps["state"]>(async () => ({ ...fine, ...state })),
  claim: vi.fn<AlertDeps["claim"]>(async () => true),
  connectionProblem: vi.fn<AlertDeps["connectionProblem"]>(async () => null),
  admins: vi.fn<AlertDeps["admins"]>(async () => [1]),
  send: vi.fn<AlertDeps["send"]>(async () => true),
  log: vi.fn<AlertDeps["log"]>(async () => {}),
  pause: async () => {},
  ...(extra as object),
});
/** Pasan los 10 minutos entre comprobaciones. */
const later = (d: AlertDeps) => d.memory.delete("revisado");

describe("avisos de averías del bot", () => {
  it("no dice nada si todo va bien, ni por uno o dos enlaces raros", async () => {
    const d = fake({ unknownLinks: 2 });
    await checkBot(d);
    expect(d.claim).not.toHaveBeenCalled();
    expect(d.send).not.toHaveBeenCalled();
  });

  it("desactivado no pregunta a Telegram ni envía", async () => {
    const d = fake({ enabled: false, stuck: 9, unknownLinks: 9 });
    await checkBot(d);
    expect(d.connectionProblem).not.toHaveBeenCalled();
    expect(d.send).not.toHaveBeenCalled();
  });

  it("junta todo en un mensaje", async () => {
    const d = fake({ stuck: 2, unknownLinks: 3 }, { connectionProblem: async () => "Telegram no consigue entregar 4 mensajes" });
    await checkBot(d);
    expect(d.claim).toHaveBeenCalledExactlyOnceWith("conexion,cola,enlaces");
    expect(d.send).toHaveBeenCalledOnce();
    expect(d.send.mock.calls[0][1]).toMatch(/varios problemas:\n• Telegram no.*\n• 2 mensajes de canales.*\n• No ha reconocido 3 enlaces/);
  });

  it("calla si ya se ha avisado hace poco", async () => {
    const d = fake({ stuck: 1 }, { claim: vi.fn(async () => false) });
    await checkBot(d);
    expect(d.send).not.toHaveBeenCalled();
  });

  it("comprueba como mucho cada 10 minutos, con lo que haya que hacer antes", async () => {
    const d = fake();
    const prepare = vi.fn(async () => {});
    await checkBot(d, prepare);
    await checkBot(d, prepare);
    expect(d.state).toHaveBeenCalledOnce();
    expect(prepare).toHaveBeenCalledOnce();
  });

  it("escribe una vez a cada persona, aunque administre varios grupos", async () => {
    const send = vi.fn(async (id: number) => id !== 2);
    expect(await deliver([-5, -6], "hola", { admins: async (g) => (g === -5 ? [1, 2] : [1, 3]), send })).toBe(2);
    expect(send.mock.calls.map(([id]) => id)).toEqual([1, 2, 3]);
  });

  it("anota en el panel que no le ha llegado a nadie", async () => {
    const d = fake({ stuck: 1 }, { send: vi.fn(async () => false) });
    await checkBot(d);
    expect(d.log).toHaveBeenCalledWith(expect.stringContaining("Iniciar"));
  });

  describe("sin base de datos", () => {
    const down = async (enabled: boolean) => {
      const d = fake({ enabled });
      await checkBot(d);
      await later(d);
      d.state.mockRejectedValue(Object.assign(new Error("clave secreta"), { code: "ECONNREFUSED" }));
      return d;
    };

    it("avisa una vez, sin enseñar el error tal cual", async () => {
      const d = await down(true);
      await checkBot(d);
      await later(d);
      await checkBot(d);
      expect(d.send).toHaveBeenCalledOnce();
      expect(d.send.mock.calls[0][1]).toContain("No puede guardar los mensajes");
      expect(d.send.mock.calls[0][1]).not.toContain("clave secreta");
      expect(d.claim).not.toHaveBeenCalled();
    });

    it("no avisa si estaban desactivados, o si se acaban de cambiar en el panel", async () => {
      const off = await down(false);
      await checkBot(off);
      expect(off.send).not.toHaveBeenCalled();
      const changed = await down(true);
      await forgetAlertState(changed.memory);
      await checkBot(changed);
      expect(changed.send).not.toHaveBeenCalled();
    });

    it("no avisa de un corte de un momento", async () => {
      const d = await down(true);
      d.state.mockReset().mockRejectedValueOnce(new Error("corte")).mockResolvedValue(fine);
      await checkBot(d);
      expect(d.send).not.toHaveBeenCalled();
    });

    it("no hace nada si falta la migración 0009", async () => {
      const d = await down(true);
      d.state.mockRejectedValue(Object.assign(new Error("no existe"), { code: "42883" }));
      await checkBot(d);
      expect(d.send).not.toHaveBeenCalled();
    });
  });
});

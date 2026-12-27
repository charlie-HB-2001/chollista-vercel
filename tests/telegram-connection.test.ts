import { describe, expect, it, vi } from "vitest";
import { reconnecting } from "@/lib/telegram/connection";

const failing = (code: string) => Promise.reject(Object.assign(new Error(code), { code }));
function setup(hangMs = 50) {
  let opened = 0;
  const close = vi.fn();
  return { close, opened: () => opened, db: reconnecting(() => ++opened, close, hangMs) };
}

describe("conexión del bot con la base de datos", () => {
  it.each(["57014", "CONNECTION_CLOSED", "ECONNRESET"])("repite la consulta con otra conexión si la que tenía estaba estropeada: %s", async (code) => {
    const { db, close } = setup();
    expect(await db.retry(async (n) => (n === 1 ? failing(code) : `con la ${n}`))).toBe("con la 2");
    expect(close).toHaveBeenCalledExactlyOnceWith(1);
    expect(db.sql()).toBe(2);
  });

  it("no espera sin fin a una conexión que no contesta", async () => {
    const { db } = setup(10);
    expect(await db.retry((n) => (n === 1 ? new Promise<number>(() => {}) : Promise.resolve(n)))).toBe(2);
  });

  it("un error de la propia consulta no se repite", async () => {
    const { db, opened } = setup();
    const query = vi.fn(() => failing("42883"));
    await expect(db.retry(query)).rejects.toMatchObject({ code: "42883" });
    expect(query).toHaveBeenCalledTimes(1);
    expect(opened()).toBe(1);
  });

  it("si la segunda también falla, lo dice: Telegram repetirá el aviso", async () => {
    const { db } = setup();
    const query = vi.fn(() => failing("57014"));
    await expect(db.retry(query)).rejects.toMatchObject({ code: "57014" });
    expect(query).toHaveBeenCalledTimes(2);
  });
});

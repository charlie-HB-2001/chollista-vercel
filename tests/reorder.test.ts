import { describe, expect, it } from "vitest";
import { byWebOrder, move, newOrders, type Ordered } from "@/lib/admin/reorder";

const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}T10:00:00Z`;
const item = (id: string, order: number, published = 1): Ordered => ({ id, order, publishedAt: day(published) });
/** Cómo queda la lista en la web después de aplicar los cambios. */
const after = (items: Ordered[], wanted: string[]) => {
  const orders = newOrders(items, wanted);
  return items.map((i) => ({ ...i, order: orders.get(i.id) ?? i.order })).sort(byWebOrder).map((i) => i.id);
};

describe("ordenar los Favoritos de una categoría", () => {
  it("reparte los números que ya había, sin tocar los que no se mueven", () => {
    const items = [item("a", 3), item("b", 8), item("c", 12), item("d", 20)];
    expect([...newOrders(items, ["c", "a", "b", "d"])]).toEqual([["c", 3], ["a", 8], ["b", 12]]);
    expect(newOrders(items, ["a", "b", "c", "d"]).size).toBe(0);
  });

  it("sube uno de Telegram y deja los demás por fecha", () => {
    const items = [item("a", 1), item("b", 2), item("t1", 1000, 5), item("t2", 1000, 4), item("t3", 1000, 3)];
    const wanted = ["t2", "a", "b", "t1", "t3"];
    expect(after(items, wanted)).toEqual(wanted);
    expect(newOrders(items, wanted).has("t3")).toBe(false);
  });

  it("cualquier orden pedido es el que sale, también con números repetidos o seguidos", () => {
    const items = [item("a", 0), item("b", 0, 2), item("c", 1), item("d", 1, 3), item("e", 1000), item("f", 1000, 2)];
    const ids = items.map((i) => i.id);
    for (let from = 0; from < ids.length; from++) for (let to = 0; to < ids.length; to++) {
      const wanted = move([...items].sort(byWebOrder).map((i) => i.id), from, to);
      expect(after(items, wanted), wanted.join()).toEqual(wanted);
      expect([...newOrders(items, wanted).values()].every((n) => n >= 0 && n <= 9999)).toBe(true);
    }
  });

  it("no acepta una lista con otros productos", () => {
    expect(() => newOrders([item("a", 1), item("b", 2)], ["a"])).toThrow();
    expect(() => newOrders([item("a", 1), item("b", 2)], ["a", "a"])).toThrow();
    expect(() => newOrders([item("a", 1), item("b", 2)], ["a", "z"])).toThrow();
  });
});

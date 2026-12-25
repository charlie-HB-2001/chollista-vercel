import { describe, expect, it } from "vitest";
import { groupMessage, MAX_MESSAGE_ITEMS, TELEGRAM_LIMIT } from "@/lib/admin/group-message";

describe("mensaje con varios productos", () => {
  it("lleva cada producto a su ficha de la web, con el aviso de publicidad y sin enlaces a Amazon", () => {
    const text = groupMessage("Selección de hoy", [{ name: "Freidora", slug: "freidora" }, { name: "Cámara Tapo", slug: "tapo-c200", validUntil: "2026-12-26T22:59:00Z" }]);
    expect(text).toMatch(/^Selección de hoy\n\n• Freidora\nhttps?:\/\/\S+\/producto\/freidora\n\n• Cámara Tapo\nHasta el 26 dic 2026, 23:59\n\S+\/producto\/tapo-c200\n\n/);
    expect(text).toContain("#publicidad");
    expect(text).not.toContain("amazon");
  });

  it("con el máximo de productos y nombres normales cabe en Telegram", () => {
    const items = Array.from({ length: MAX_MESSAGE_ITEMS }, () => ({ name: "n".repeat(70), slug: "s".repeat(60), validUntil: "2026-12-26T22:59:00Z" }));
    expect(groupMessage("Selección", items).length).toBeLessThan(TELEGRAM_LIMIT);
  });
});

import { describe, expect, it } from "vitest";
import { canUndo, undoPatch } from "@/lib/admin/undo";

const entry = (changes: Record<string, [unknown, unknown]>, table_name = "products", action = "update") => ({ table_name, action, changes }) as Parameters<typeof canUndo>[0];

describe("deshacer un cambio de la auditoría", () => {
  it("devuelve cada campo a su valor anterior", () => {
    const e = entry({ name: ["Taza", "Vaso"], brand: [null, "Marca"], keywords: [["té"], []] });
    expect(canUndo(e)).toBe(true);
    expect(undoPatch(e, { name: "Vaso", brand: "Marca", keywords: [] })).toEqual({ name: "Taza", brand: null, keywords: ["té"] });
  });

  it("un chollo pausado o publicado por error vuelve a su estado, con su fecha de publicación", () => {
    const e = entry({ status: ["pending", "published"], published_at: [null, "2026-12-25T19:00:00+00:00"] }, "deals");
    expect(canUndo(e)).toBe(true);
    expect(undoPatch(e, { status: "published", published_at: "2026-12-25T19:00:00+00:00" })).toEqual({ status: "pending", published_at: null });
  });

  it("no pisa lo que se ha cambiado después", () => {
    expect(undoPatch(entry({ name: ["Taza", "Vaso"], brand: [null, "Marca"] }), { name: "Copa", brand: "Marca" })).toBeNull();
  });

  it("no hace nada si ya está como antes", () => {
    expect(undoPatch(entry({ name: ["Taza", "Vaso"] }), { name: "Taza" })).toEqual({});
  });

  it("deja fuera las altas, los borrados y lo que tiene sus propias comprobaciones", () => {
    expect(canUndo(entry({ name: [null, "Vaso"] }, "products", "insert"))).toBe(false);
    expect(canUndo(entry({ asin: ["B07XLML2YS", "B07XLML2YT"], link_status: ["verified", "pending_review"] }))).toBe(false);
    expect(canUndo(entry({ source_post_id: ["a", "b"] }, "deals"))).toBe(false);
    expect(canUndo(entry({ role: ["owner", "editor"] }, "admin_users"))).toBe(false);
    expect(canUndo(entry({ status: ["active", "revoked"] }, "sources"))).toBe(false);
    expect(canUndo(entry({}))).toBe(false);
  });
});

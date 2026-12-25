import { describe, expect, it } from "vitest";
import { dealChange, readMarked, writeMarked } from "@/lib/admin/marked";

const now = Date.parse("2026-12-25T19:00:00Z");
const product = { status: "active", link_status: "verified" };
const deal = { published_at: "2026-12-20T10:00:00Z", valid_until: "2026-12-24T22:59:00Z", products: product };

describe("registros marcados", () => {
  it("se leen como se escriben, con su última modificación", () => {
    const items = [{ id: "11111111-2222-3333-4444-555555555555", updatedAt: "2026-12-25T19:00:00.123456+00:00" }];
    expect(readMarked(writeMarked(items))).toEqual(items);
  });

  it("rechaza lo que no ha enviado la página", () => {
    expect(readMarked("hola")).toBeNull();
    expect(readMarked("11111111-2222-3333-4444-555555555555")).toBeNull();
    const twice = "11111111-2222-3333-4444-555555555555|2026-12-25T19:00:00Z";
    expect(readMarked(`${twice},${twice}`)).toBeNull();
  });
});

describe("cambio de varios chollos", () => {
  it("la fecha es el final del día en Madrid y no toca el estado", () => {
    expect(dealChange(deal, { end: "1", status: "" }, now)).toEqual({ patch: { valid_until: "2026-12-26T22:59:00.000Z" } });
    expect(dealChange(deal, { end: "sin-fecha", status: "" }, now)).toEqual({ patch: { valid_until: null } });
  });

  it("uno caducado no se publica, salvo que se le ponga a la vez una fecha nueva", () => {
    expect(dealChange(deal, { end: "", status: "published" }, now).error).toContain("fecha de fin");
    expect(dealChange(deal, { end: "3", status: "published" }, now)).toEqual({ patch: { status: "published", valid_until: "2026-12-28T22:59:00.000Z" } });
  });

  it("no se publica con el producto sin activar o el enlace sin verificar", () => {
    const publish = { end: "sin-fecha", status: "published" } as const;
    expect(dealChange({ ...deal, products: { ...product, status: "archived" } }, publish, now).error).toContain("no está activo");
    expect(dealChange({ ...deal, products: { ...product, link_status: "pending_review" } }, publish, now).error).toContain("sin verificar");
    expect(dealChange({ ...deal, products: null }, publish, now).error).toContain("no está activo");
  });

  it("al publicarlo por primera vez anota la fecha, y retirarlo no exige nada", () => {
    expect(dealChange({ ...deal, published_at: null, valid_until: null }, { end: "", status: "published" }, now)).toEqual({ patch: { status: "published", published_at: "2026-12-25T19:00:00.000Z" } });
    expect(dealChange({ ...deal, products: null }, { end: "", status: "unavailable" }, now)).toEqual({ patch: { status: "unavailable" } });
  });
});

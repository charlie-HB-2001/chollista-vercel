import { describe, expect, it } from "vitest";
import { deals } from "@/data/deals";
import { products, productById } from "@/data/products";
import saved from "@/data/verifications.json";
import { publicProductUrl } from "@/lib/amazon";
import {
  applyLinkCheck,
  applyPriceCheck,
  mergeVerifications,
  parsePrice,
  priceStatus,
  type VerificationFile,
} from "@/lib/verification";

const NOW = Date.parse("2026-12-21T20:00:00Z");
const at = "2026-12-21T19:00:00Z";
const deal = deals[0];
const product = productById[deal.productId];
const asin = product.asin!;
const empty: VerificationFile = { version: 1, links: {}, prices: {} };
const known = {
  products: Object.fromEntries(products.map((p) => [p.id, p.asin])),
  deals: Object.fromEntries(deals.map((d) => [d.id, productById[d.productId].asin])),
};
const price = (over = {}) => ({ version: 1, links: {}, prices: { [deal.id]: { asin, active: true, price: 20, previousPrice: 40, checkedAt: at, ...over } } });

describe("estado del precio", () => {
  it("distingue sin verificar, verificado y pendiente de actualizar", () => {
    expect(priceStatus({ verifiedAt: null }, NOW)).toBe("unverified");
    expect(priceStatus({ verifiedAt: at }, NOW)).toBe("verified");
    expect(priceStatus({ verifiedAt: "2026-12-20T19:59:00Z" }, NOW)).toBe("stale");
    expect(priceStatus({ verifiedAt: at }, null)).toBe("stale");
  });
});

describe("parsePrice", () => {
  it.each([["24,95", 24.95], ["24.95", 24.95], ["1.234,56 €", 1234.56], ["1.234", 1234], ["30", 30]])("lee %s", (t, n) => expect(parsePrice(t)).toBe(n));
  it.each(["", "abc", "0", "-5", "12,345", "1,2,3"])("rechaza «%s»", (t) => expect(parsePrice(t)).toBeNull());
});

describe("aplicar comprobaciones", () => {
  it("usa el precio comprobado y calcula el descuento sin alterar el original", () => {
    const r = applyPriceCheck(deal, asin, price().prices[deal.id]);
    expect(r.pricing).toMatchObject({ price: 20, previousPrice: 40, discountPercent: 50, verifiedAt: at, source: "manual_verified" });
    expect(deal.pricing.verifiedAt).toBeNull();
  });
  it("retira un chollo terminado", () => {
    expect(applyPriceCheck(deal, asin, { asin, active: false, price: null, previousPrice: null, checkedAt: at }).status).toBe("expired");
  });
  it("ignora comprobaciones de otro ASIN", () => {
    expect(applyPriceCheck(deal, "B000000000", price().prices[deal.id])).toBe(deal);
    expect(applyLinkCheck(product, { asin: "B000000000", result: "ok", checkedAt: at })).toBe(product);
  });
  it("un enlace erróneo deja de ofrecerse", () => {
    expect(publicProductUrl(product, null)).toContain(asin);
    expect(publicProductUrl(applyLinkCheck(product, { asin, result: "wrong", checkedAt: at }), null)).toBeNull();
    expect(applyLinkCheck(product, { asin, result: "ok", checkedAt: at }).linkStatus).toBe("verified");
  });
});

describe("importar comprobaciones", () => {
  it("guarda una válida y conserva la más reciente", () => {
    const first = mergeVerifications(empty, price(), known, NOW);
    expect(first).toMatchObject({ errors: [], applied: 1 });
    const older = mergeVerifications(first.data, price({ price: 10, checkedAt: "2026-12-20T10:00:00Z" }), known, NOW);
    expect(older.applied).toBe(0);
    expect(older.data.prices[deal.id].price).toBe(20);
  });
  it.each([
    ["otro ASIN", price({ asin: "B000000000" })],
    ["fecha futura", price({ checkedAt: "2027-01-01T00:00:00Z" })],
    ["precio anterior menor", price({ previousPrice: 10 })],
    ["precio nulo", price({ price: null })],
    ["chollo desconocido", { version: 1, links: {}, prices: { nada: { asin } } }],
    ["formato", { hola: 1 }],
  ])("rechaza %s sin guardar nada", (_, incoming) => {
    const r = mergeVerifications(empty, incoming, known, NOW);
    expect(r.errors).toHaveLength(1);
    expect(r.data).toEqual(empty);
  });
  it("el archivo guardado es válido y corresponde al catálogo", () => {
    expect(mergeVerifications(empty, saved, known, Date.now()).errors).toEqual([]);
  });
});

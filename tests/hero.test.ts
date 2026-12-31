import { expect, it } from "vitest";
import type { HeroPicks } from "@/data/hero";
import { countdown, heroWidgets, matchesFilter } from "@/lib/hero";
import { getDeals, getFavorites, type DealEntry } from "@/lib/repository";

const now = Date.parse("2026-12-30T12:00:00Z");
const favorites = await getFavorites();
const [base] = await getDeals();
const none: HeroPicks = { historicLowDealId: null, coupon: null, topVoted: null };
const deal = (id: string, more: Partial<DealEntry> = {}): DealEntry => ({ ...base, id, productId: id, validUntil: null, ...more });
const priced = (discountPercent: number): DealEntry["pricing"] => ({ currency: "EUR", price: 80, previousPrice: 100, discountPercent, source: "amazon_api", observedAt: "2026-12-30T11:00:00Z", verifiedAt: "2026-12-30T11:00:00Z" });
const build = (deals: DealEntry[], picks = none) => heroWidgets({ deals, favorites, picks, now });

it("sin datos comprobados no habla de chollos flash, mínimos, votos ni cupones propios, ni enseña precios sin verificar", () => {
  const w = build([deal("a"), deal("b")]);
  expect([w.flash?.label, w.low?.label, w.top?.label]).toEqual(["new", "new", "favorite"]);
  expect(w.coupon.coupon).toBeNull();
  expect(w.flash?.pricing).toBeNull();
  for (const filter of ["flash", "minimos"] as const) expect([w.flash!, w.low!, w.coupon, w.top!].some((c) => matchesFilter(c, filter))).toBe(false);
});

it("solo es flash con fecha de fin o rebaja comprobada", () => {
  const dated = build([deal("a"), deal("b", { validUntil: "2026-12-31T00:00:00Z" })]);
  expect(dated.flash).toMatchObject({ label: "flash", validUntil: "2026-12-31T00:00:00Z" });
  expect(matchesFilter(dated.flash!, "flash")).toBe(true);
  expect(build([deal("a"), deal("b", { pricing: priced(20) })]).flash).toMatchObject({ label: "flash", pricing: { discountPercent: 20 } });
  expect(build([deal("a", { pricing: { ...priced(20), verifiedAt: null } })]).flash?.label).toBe("new");
});

it("el chollo flash es el que antes termina, sin contar los terminados", () => {
  const w = build([deal("tarde", { validUntil: "2027-01-02T00:00:00Z" }), deal("ya", { validUntil: "2026-12-30T11:00:00Z" }), deal("pronto", { validUntil: "2026-12-30T20:00:00Z" })]);
  expect(w.flash?.validUntil).toBe("2026-12-30T20:00:00Z");
});

it("una rebaja comprobada es una bajada de precio; mínimo histórico, solo si está señalado", () => {
  const deals = [deal("a", { validUntil: "2026-12-31T00:00:00Z" }), deal("b", { pricing: priced(10) }), deal("c", { pricing: priced(20) })];
  expect(build(deals).low).toMatchObject({ label: "drop", pricing: { discountPercent: 20 } });
  const low = build(deals, { ...none, historicLowDealId: "b" }).low!;
  expect(low).toMatchObject({ label: "low", pricing: { discountPercent: 10 } });
  expect(matchesFilter(low, "minimos")).toBe(true);
  expect(build(deals, { ...none, historicLowDealId: "a" }).low?.label).toBe("drop");
});

it("los votos y el cupón salen si los hay, y el cupón caducado no", () => {
  const coupon = { code: "X", title: "t", text: "t", validUntil: "2026-12-31T00:00:00Z" };
  const w = build([deal("a"), deal("b")], { historicLowDealId: null, coupon, topVoted: { dealId: "b", votes: 7 } });
  expect(w.top).toMatchObject({ label: "top", votes: 7 });
  expect(matchesFilter(w.coupon, "flash")).toBe(true);
  expect(build([], { ...none, coupon: { ...coupon, validUntil: "2026-12-30T00:00:00Z" } }).coupon.coupon).toBeNull();
});

it("sin chollos rellena con favoritos distintos", () => {
  const w = build([]);
  expect(new Set([w.flash?.href, w.low?.href, w.top?.href]).size).toBe(3);
  expect(w.flash?.label).toBe("favorite");
});

it("cuenta atrás", () => {
  expect(countdown("2026-12-30T14:10:28Z", now)).toBe("02:10:28");
  expect(countdown("2027-01-02T12:00:05Z", now)).toBe("3 d 00:00:05");
  expect(countdown("2026-12-30T12:00:00Z", now)).toBeNull();
});

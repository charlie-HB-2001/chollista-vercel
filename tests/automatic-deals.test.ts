import { describe, expect, it, vi } from "vitest";
import { automaticDeals } from "@/lib/repository";
import type { AmazonItem } from "@/lib/verification";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const NOW = Date.parse("2026-12-25T12:00:00Z");
const ASIN = "B07XLML2YS";
type Args = Parameters<typeof automaticDeals>;
const catalog = (origin?: "users" | "channel"): Args[0] => ({
  products: [{ id: "p-a", slug: "a", name: "A", brand: null, description: "a", categoryId: "cocina", subcategory: null, asin: ASIN, linkStatus: "resolved", image: null, status: "active", keywords: [] }],
  favorites: [{ id: "fav-a", productId: "p-a", categoryId: "cocina", sortOrder: 1000, publishedAt: "2026-12-25T10:00:00Z", status: "published", featured: false, origin }],
  deals: [],
});
const item = (extra: Partial<AmazonItem> = {}) => ({ [ASIN]: { title: "A", price: 80, previousPrice: 100, available: true, checkedAt: "2026-12-25T11:00:00Z", ...extra } });

describe("paso automático a Chollos", () => {
  it("solo con una rebaja comprobada en Amazon", () => {
    expect(automaticDeals(catalog("channel"), item(), NOW)).toMatchObject([{ productId: "p-a", pricing: { price: 80, previousPrice: 100, discountPercent: 20, source: "amazon_api" } }]);
    for (const items of [{}, item({ previousPrice: null }), item({ price: 95 }), item({ available: false }), item({ price: null }), item({ checkedAt: "2026-12-23T11:00:00Z" })]) expect(automaticDeals(catalog("channel"), items, NOW)).toEqual([]);
  });

  it("lo que proponen los usuarios y la selección propia no pasan nunca", () => {
    expect(automaticDeals(catalog("users"), item(), NOW)).toEqual([]);
    expect(automaticDeals(catalog(), item(), NOW)).toEqual([]);
  });
});

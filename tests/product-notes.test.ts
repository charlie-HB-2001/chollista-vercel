import { describe, expect, it } from "vitest";
import { automaticText, productNotes } from "@/data/product-notes";
import { isOutdated } from "@/lib/ending";

describe("descripciones de lo que publica el bot", () => {
  it.each(Object.entries(productNotes))("%s: breve, sin precio ni promesas y con fuentes que no son Amazon", (asin, n) => {
    expect(asin).toMatch(/^B[0-9A-Z]{9}$/);
    expect(n.text.length).toBeGreaterThanOrEqual(80);
    expect(n.text.length).toBeLessThanOrEqual(160);
    expect(n.text).not.toMatch(/€|hemos probado|el mejor|estrellas|a buen precio| — /i);
    expect(automaticText.test(n.text)).toBe(false);
    for (const s of n.sources ?? []) expect(s.url).toMatch(/^https:\/\/(?!([\w-]+\.)*(amazon|amzn)\.)/);
  });

  it("no se repiten", () => {
    const texts = Object.values(productNotes).map((n) => n.text);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe("chollos sin comprobar", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  const deal = (publishedAt: string, validUntil: string | null = null, verifiedAt: string | null = null) => ({ publishedAt, validUntil, pricing: { verifiedAt } });

  it("caducan a los 7 días si no tienen fecha de fin ni precio reciente", () => {
    expect(isOutdated(deal("2026-12-24T12:00:00Z"), now)).toBe(true);
    expect(isOutdated(deal("2026-12-24T12:00:01Z"), now)).toBe(false);
    expect(isOutdated(deal("2026-12-01T12:00:00Z", "2027-01-05T00:00:00Z"), now)).toBe(false);
    expect(isOutdated(deal("2026-12-01T12:00:00Z", null, "2026-12-31T09:00:00Z"), now)).toBe(false);
    expect(isOutdated(deal("2026-12-01T12:00:00Z", null, "2026-12-29T09:00:00Z"), now)).toBe(true);
  });
});

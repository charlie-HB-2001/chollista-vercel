import { describe, expect, it } from "vitest";
import { generateMetadata } from "@/app/(web)/producto/[slug]/page";
import sitemap from "@/app/sitemap";
import { guides } from "@/data/guides";
import { allProfiles, profileOf } from "@/data/product-profiles";
import { products } from "@/data/products";

const metadata = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) });

describe("datos del fabricante en las fichas", () => {
  it.each(allProfiles.map((p) => [p.model, p] as const))("%s: completos, con fuente y sin promesas", (_, p) => {
    expect(products.some((x) => x.asin === p.asin)).toBe(true);
    expect(p.facts.length).toBeGreaterThanOrEqual(5);
    expect(p.mind.length).toBeGreaterThanOrEqual(2);
    expect(p.metaTitle.length).toBeLessThanOrEqual(55);
    expect(p.metaDescription.length).toBeGreaterThanOrEqual(100);
    expect(p.metaDescription.length).toBeLessThanOrEqual(160);
    expect(p.sources.length).toBeGreaterThan(0);
    for (const s of p.sources) expect(s.url).toMatch(/^https:\/\/(?!([\w-]+\.)*(amazon|amzn)\.)/);
    const text = [p.metaTitle, p.metaDescription, p.fits, ...p.mind, ...p.facts.map((f) => f.value)].join("\n");
    expect(text).not.toMatch(/€|hemos probado|nuestra experiencia|el mejor|estrellas|valoraci[oó]n|a buen precio| — |undefined/i);
  });

  it("no repiten título ni resumen, tampoco con las guías", () => {
    for (const key of ["metaTitle", "metaDescription"] as const) expect(new Set(allProfiles.map((p) => p[key])).size).toBe(allProfiles.length);
    const guideTitles = new Set(guides.map((g) => g.metaTitle));
    for (const p of allProfiles) expect(guideTitles).not.toContain(p.metaTitle);
  });

  it("dejan de salir si el producto cambia de ASIN o no tiene", () => {
    expect(profileOf({ asin: "B07XLML2YS" })?.model).toContain("Tapo C200");
    expect(profileOf({ asin: "B000000000" })).toBeNull();
    expect(profileOf({ asin: "constructor" })).toBeNull();
    expect(profileOf({ asin: null })).toBeNull();
  });

  it("a Google solo se le ofrecen las fichas que los tienen", async () => {
    const listed = (await sitemap()).map((p) => new URL(p.url).pathname).filter((p) => p.startsWith("/producto/"));
    expect(listed).toHaveLength(allProfiles.length);
    for (const product of products) {
      const { robots } = await metadata(product.slug);
      expect(listed.includes(`/producto/${product.slug}`), product.slug).toBe(robots === undefined);
      expect(robots === undefined).toBe(profileOf(product) !== null);
    }
  });
});

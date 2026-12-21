import { describe, expect, it, vi } from "vitest";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { products, productById } from "@/data/products";
import { amazonLinkRel, amazonProductUrl, isValidAsin } from "@/lib/amazon";

describe("catálogo", () => {
  it("ids, slugs y ASIN son únicos", () => {
    const uniq = (xs: unknown[]) => new Set(xs).size === xs.length;
    expect(uniq(products.map((p) => p.id))).toBe(true);
    expect(uniq(products.map((p) => p.slug))).toBe(true);
    expect(uniq(products.map((p) => p.asin).filter(Boolean))).toBe(true);
  });

  it("todo ASIN tiene formato válido y los productos sin ASIN están pendientes de revisión", () => {
    for (const p of products) {
      if (p.asin) expect(isValidAsin(p.asin), p.id).toBe(true);
      else expect(p.linkStatus, p.id).toBe("pending_review");
    }
  });

  it("favoritos y chollos apuntan a productos existentes", () => {
    for (const f of favorites) expect(productById[f.productId], f.id).toBeDefined();
    for (const d of deals) expect(productById[d.productId], d.id).toBeDefined();
  });

  it("Favoritos tiene los 43 productos indicados", () => {
    expect(favorites).toHaveLength(43);
  });

  it("los precios de los chollos no figuran como verificados", () => {
    for (const d of deals) {
      expect(d.pricing.verifiedAt).toBeNull();
      expect(d.pricing.source).toBe("source_document");
    }
  });
});

describe("enlaces de Amazon", () => {
  it("apuntan a amazon.es/dp/ASIN sin etiquetas de terceros", () => {
    expect(amazonProductUrl("B07XLML2YS", null)).toBe("https://www.amazon.es/dp/B07XLML2YS");
    expect(amazonProductUrl(null, null)).toBeNull();
    expect(amazonProductUrl("no-valido", null)).toBeNull();
  });

  it("llevan el ID de Chollista si no se define otro", () => {
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", undefined);
    expect(amazonProductUrl("B07XLML2YS")).toBe("https://www.amazon.es/dp/B07XLML2YS?tag=chollista0b-21");
    vi.unstubAllEnvs();
  });

  it("añaden la etiqueta propia solo cuando se configura", () => {
    expect(amazonProductUrl("B07XLML2YS", "mitienda-21")).toBe("https://www.amazon.es/dp/B07XLML2YS?tag=mitienda-21");
    expect(amazonLinkRel("mitienda-21")).toContain("sponsored");
    expect(amazonLinkRel(null)).toContain("nofollow");
  });

  it("ningún dato contiene enlaces acortados ni de terceros", () => {
    const blob = JSON.stringify({ products, favorites, deals });
    expect(blob).not.toMatch(/amzlink|amzn\.to|tag=/i);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { products, productById } from "@/data/products";
import { prices } from "@/data/prices";
import { amazonLinkRel, amazonProductUrl } from "@/lib/amazon";
import { validateCatalog } from "@/lib/catalog/validators";

describe("catálogo", () => {
  it("pasa todos los validadores: formato, duplicados y referencias", () => {
    expect(validateCatalog(products, prices, deals, Date.now())).toEqual([]);
  });

  it("favoritos y chollos apuntan a productos existentes", () => {
    for (const f of favorites) expect(productById[f.productId], f.id).toBeDefined();
    for (const d of deals) expect(productById[d.productId], d.id).toBeDefined();
  });

  it("Favoritos tiene los 43 productos indicados", () => {
    expect(favorites).toHaveLength(43);
  });

  it("conserva los 45 ASIN originales", () => {
    const asins = products.map((p) => p.asin).join();
    for (const row of readFileSync("docs/enlaces.md", "utf8").matchAll(/\| (B0[A-Z0-9]{8}) \|/g)) expect(asins).toContain(row[1]);
    expect(products.length).toBeGreaterThanOrEqual(45);
  });

  it("los precios de los chollos no figuran como verificados", () => {
    for (const d of deals) {
      expect(d.pricing.verifiedAt).toBeNull();
      expect(d.pricing.source).toBe("source_document");
      expect(d.pricing.discountPercent).toBeNull();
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
    expect(amazonLinkRel("mitienda-21")).not.toContain("noreferrer");
    expect(amazonLinkRel(null)).toContain("nofollow");
  });

  it("ningún dato contiene enlaces acortados ni de terceros", () => {
    const blob = JSON.stringify({ products, prices, favorites, deals });
    expect(blob).not.toMatch(/amzlink|amzn\.to|tag=/i);
  });
});

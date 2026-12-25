import { describe, expect, it, vi } from "vitest";
import { groupOf } from "@/data/category-groups";
import { publicProductUrl } from "@/lib/amazon";
import { getProductDetail, productSlugs, relatedFavorites } from "@/lib/product-detail";
import { getDeals, getFavorites } from "@/lib/repository";

const favorites = await getFavorites();
const deals = await getDeals();

describe("ficha de producto", () => {
  it("hay una, y solo una, por cada producto publicado", async () => {
    const slugs = await productSlugs();
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(slugs)).toEqual(new Set([...favorites, ...deals].map((x) => x.product.slug)));
  });

  it("enlaza al mismo producto de Amazon que las tarjetas y no lleva campos internos", async () => {
    for (const x of [...favorites, ...deals]) {
      const detail = (await getProductDetail(x.product.slug))!;
      expect(publicProductUrl(detail.product)).toBe(publicProductUrl(x.product));
      expect(detail.product).not.toHaveProperty("source");
      expect(detail.product).not.toHaveProperty("verification");
    }
  });

  it("una dirección desconocida no tiene ficha", async () => {
    expect(await getProductDetail("no-existe")).toBeNull();
    expect(await getProductDetail("constructor")).toBeNull();
  });

  it("los relacionados son de la misma categoría, sin el propio producto y con la marca primero", () => {
    for (const f of favorites) {
      const related = relatedFavorites(f.product, favorites);
      expect(related.some((r) => r.productId === f.productId)).toBe(false);
      expect(related.every((r) => groupOf(r.product.categoryId) === groupOf(f.product.categoryId))).toBe(true);
    }
    const anker = favorites.find((f) => f.productId === "p-anker-nano-ii-65w")!;
    expect(relatedFavorites(anker.product, favorites).slice(0, 2).map((r) => r.product.brand)).toEqual(["Anker", "Anker"]);
  });

  it("un producto sin categoría propia también lleva a otros, primero los que se le parecen", () => {
    const camera = { ...favorites[0].product, id: "nuevo", brand: null, keywords: [], categoryId: "otros" as const, name: "Soporte de pared para cámara" };
    const related = relatedFavorites(camera, favorites);
    expect(related).toHaveLength(3);
    expect(related[0].product.name).toMatch(/cámara|soporte/i);
  });

  it("si la oferta caduca, la ficha sigue y ya no la anuncia", async () => {
    vi.resetModules();
    vi.doMock("@/data/deals", async (original) => {
      const m = await original<typeof import("@/data/deals")>();
      return { deals: m.deals.map((d) => ({ ...d, status: "expired" })) };
    });
    const { getProductDetail: get } = await import("@/lib/product-detail");
    const detail = (await get("mizon-crema-facial-colageno"))!;
    expect(detail.deal).toBeNull();
    expect(detail.pricing).toBeNull();
    vi.doUnmock("@/data/deals");
    vi.resetModules();
  });
});

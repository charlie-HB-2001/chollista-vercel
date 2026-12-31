import { afterEach, describe, expect, it, vi } from "vitest";
import { catalogFromRows, type PublicRows } from "@/lib/catalog/public";

const product = (id: string, extra: Partial<PublicRows["products"][number]> = {}): PublicRows["products"][number] => ({
  id: `uuid-${id}`, app_id: `p-${id}`, slug: id, name: `Producto ${id}`, brand: null, description: "Descripción", category_id: "cocina", subcategory: null,
  asin: "B07XLML2YS", store: null, affiliate_url: null, link_status: "resolved", image_url: null, image_alt: null, image_source: null, keywords: [], status: "active", ...extra,
});
const favorite = (id: string, category_id = "cocina"): PublicRows["favorites"][number] => ({
  app_id: `fav-${id}`, product_id: `uuid-${id}`, category_id, editorial_note: null, featured: false, sort_order: 1, status: "published", published_at: "2026-12-20T08:00:00+00:00", origin: "editorial",
});
const deal = (id: string): PublicRows["deals"][number] => ({
  app_id: `deal-${id}`, product_id: `uuid-${id}`, category_id: "cocina", headline: "Oferta", summary: null, highlights: ["Uno"], status: "published", published_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(), valid_until: null,
});
const rows: PublicRows = {
  categories: [{ id: "cocina", name: "Cocina", description: null, sort_order: 1 }],
  products: [product("a"), product("b")],
  favorites: [favorite("a")],
  deals: [deal("b")],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("@supabase/supabase-js");
  vi.restoreAllMocks();
  vi.resetModules();
});

/** Carga la web con Supabase configurado y una respuesta preparada. */
async function withSupabase(answer: (table: string) => { data: unknown; error: unknown }) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://prueba.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_prueba");
  const asked: string[] = [];
  vi.doMock("@supabase/supabase-js", () => ({
    createClient: () => ({
      from: (table: string) => {
        let page: [number, number] | null = null;
        // Como Supabase: nunca más de 1000 filas, aunque haya más.
        const cut = (a: { data: unknown; error: unknown }) => (Array.isArray(a.data) ? { ...a, data: a.data.slice(page?.[0] ?? 0, Math.min((page?.[1] ?? Infinity) + 1, (page?.[0] ?? 0) + 1000)) } : a);
        const query = { select: (columns: string) => (asked.push(`${table}: ${columns}`), query), order: () => query, range: (from: number, to: number) => ((page = [from, to]), query), abortSignal: async () => cut(answer(table)) };
        return query;
      },
    }),
  }));
  return { asked, repo: await import("@/lib/repository"), detail: await import("@/lib/product-detail") };
}

describe("catálogo leído de Supabase", () => {
  it("usa los identificadores de la web y nunca trae el precio anotado en el panel", () => {
    const c = catalogFromRows(rows);
    expect(c.favorites[0]).toMatchObject({ id: "fav-a", productId: "p-a" });
    expect(c.deals[0]).toMatchObject({ id: "deal-b", productId: "p-b", summary: "", pricing: { price: null, verifiedAt: null } });
    expect(JSON.stringify(c)).not.toContain("uuid-");
  });

  it("una categoría oculta retira sus productos, favoritos y chollos", () => {
    const c = catalogFromRows({
      ...rows,
      products: [product("a", { category_id: "oculta" }), product("b")],
      favorites: [favorite("a"), favorite("b", "oculta")],
    });
    expect(c.products.map((p) => p.id)).toEqual(["p-b"]);
    expect(c.favorites).toEqual([]);
    expect(c.deals).toHaveLength(1);
  });

  it("enseña la marca que dice el nombre solo en lo que llega de Telegram, y sin pisar la del panel", () => {
    const brand = (origin: string, saved: string | null) =>
      catalogFromRows({ ...rows, products: [product("a", { name: "Mahou Clásica, Cerveza Lager", brand: saved })], favorites: [{ ...favorite("a"), origin: origin as "users" }] }).products[0].brand;
    expect(brand("users", null)).toBe("Mahou");
    expect(brand("channel", null)).toBe("Mahou");
    expect(brand("users", "Cervezas Mahou")).toBe("Cervezas Mahou");
    expect(brand("editorial", null)).toBeNull();
  });

  it("descarta una foto que la web no puede mostrar", () => {
    const image = (image_url: string) => catalogFromRows({ ...rows, products: [product("a", { image_url, image_alt: "Foto", image_source: "own" })] }).products[0].image;
    expect(image("https://example.com/a.jpg")).toBeNull();
    expect(image("https://m.media-amazon.com/images/I/a.jpg")).toMatchObject({ alt: "Foto" });
  });

  it("las páginas enseñan lo publicado en Supabase", async () => {
    const { asked, repo, detail } = await withSupabase((t) => ({ data: rows[t as keyof PublicRows], error: null }));
    expect((await repo.getFavorites()).map((f) => f.product.slug)).toEqual(["a"]);
    expect((await repo.getDeals()).map((d) => d.product.slug)).toEqual(["b"]);
    expect(await detail.productSlugs()).toEqual(["a", "b"]);
    expect((await detail.getProductDetail("b"))?.category.name).toBe("Cocina");
    expect(asked.some((q) => /deal_prices|review_notes|source_|verification/.test(q))).toBe(false);
  });

  it("un chollo sin fecha de fin sale solo de la lista a la semana, y su ficha sigue", async () => {
    const old = { ...deal("b"), published_at: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString() };
    const { repo, detail } = await withSupabase((t) => ({ data: t === "deals" ? [old] : rows[t as keyof PublicRows], error: null }));
    expect(await repo.getDeals()).toEqual([]);
    expect(await detail.getProductDetail("b")).toMatchObject({ deal: null, product: { slug: "b" } });
  });

  it("pone nuestra descripción a lo que publica el bot, sin pisar la del panel", () => {
    const shown = (origin: string, extra: Parameters<typeof product>[1]) => catalogFromRows({ ...rows, products: [product("a", extra)], favorites: [{ ...favorite("a"), origin: origin as "users" }] }).products[0];
    const arrived = { asin: "B000KKLXDS", name: "Bolso Bandolera Eastpack", description: "Lo ha propuesto una persona de nuestro grupo de Telegram. Consulta en Amazon su precio." };
    expect(shown("users", arrived)).toMatchObject({ slug: "a", name: "Bandolera Eastpak The One", description: expect.stringContaining("2,5 litros") });
    expect(shown("users", { ...arrived, name: "Mi nombre", description: "Mi texto" })).toMatchObject({ name: "Mi nombre", description: "Mi texto" });
    expect(shown("editorial", arrived)).toMatchObject({ name: arrived.name, description: arrived.description });
    expect(shown("users", { name: "Cuponaco Depiladora IPL" }).name).toBe("Depiladora IPL");
  });

  it("con más de 1000 productos no se pierde ninguno, y al compilar solo se preparan las fichas propias", async () => {
    const ids = Array.from({ length: 2300 }, (_, i) => `t${i}`);
    const many: PublicRows = {
      ...rows,
      products: [...ids.map((id) => product(id)), ...rows.products],
      favorites: [...rows.favorites, ...ids.map((id) => ({ ...favorite(id), origin: "users" }))],
    };
    const { repo, detail } = await withSupabase((t) => ({ data: many[t as keyof PublicRows], error: null }));
    expect(await repo.getFavorites()).toHaveLength(2301);
    expect(await repo.getDeals()).toHaveLength(1);
    expect(await detail.productSlugs()).toEqual(["a", "b"]);
    expect((await detail.getProductDetail("t2299"))?.favorite?.origin).toBe("users");
  });
});

describe("si Supabase falla y no hay lectura guardada", () => {
  const down = () => ({ data: null, error: { code: "500", message: "caído" } });

  it("la web mantiene Favoritos y fichas, sin chollos", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { repo, detail } = await withSupabase(down);
    expect((await repo.getFavorites()).length).toBeGreaterThan(0);
    expect(await repo.getDeals()).toEqual([]);
    const [slug] = await detail.productSlugs();
    expect((await detail.getProductDetail(slug))?.deal).toBeNull();
    expect(log.mock.calls[0][0]).toContain("[catalogo]");
  });

  it("un catálogo vacío cuenta como fallo", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { repo } = await withSupabase(() => ({ data: [], error: null }));
    expect((await repo.getFavorites()).length).toBeGreaterThan(0);
  });

  it("al compilar se detiene, para no publicar datos antiguos", async () => {
    const { repo } = await withSupabase(down);
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await expect(repo.getFavorites()).rejects.toThrow("caído");
  });
});

it("un producto de otra tienda lleva su nombre y su enlace, y los de Amazon no cambian", () => {
  const url = "https://s.click.aliexpress.com/e/_abc";
  const { products } = catalogFromRows({ ...rows, products: [product("a"), product("b", { asin: null, store: "AliExpress", affiliate_url: url })] });
  expect(products[0]).not.toHaveProperty("offer");
  expect(products[1]).toMatchObject({ asin: null, offer: { store: "AliExpress", url } });
});

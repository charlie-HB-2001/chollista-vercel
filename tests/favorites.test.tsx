import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductCard, ProductRow } from "@/components/product-card";
import { categoryGroups } from "@/data/category-groups";
import { favorites } from "@/data/favorites";
import { countByGroup } from "@/lib/category-counts";
import {
  availableFavoriteSorts,
  defaultFavoriteFilters,
  favoriteFiltersFromParams,
  favoriteFiltersToParams,
  favoriteSources,
  filterFavorites,
} from "@/lib/favorite-filters";
import { dealListing, favoriteListing, withFavorites, withOffers } from "@/lib/listing";
import { getDeals, getFavorites, getHomeSelection } from "@/lib/repository";
import { withFavoriteFilterFields } from "@/lib/search-index";
import { currentPrice } from "@/lib/verification";

const clock = vi.hoisted(() => ({ now: null as number | null }));
vi.mock("@/components/use-now", () => ({ useNow: () => clock.now }));

const favs = (await getFavorites()).map(withFavoriteFilterFields);
const deals = await getDeals();
const all = defaultFavoriteFilters;
const search = (query: string, group = all.group) => filterFavorites(favs, { ...all, query, group }).map((f) => f.productId);

afterEach(() => {
  clock.now = null;
  vi.doUnmock("@/data/deals");
  vi.doUnmock("@/data/favorites");
  vi.resetModules();
});

describe("filterFavorites", () => {
  it("«Hogar» agrupa Limpieza y hogar con Básicos de casa", () => {
    const hogar = filterFavorites(favs, { ...all, group: "hogar" });
    expect(new Set(hogar.map((f) => f.categoryId))).toEqual(new Set(["limpieza-hogar", "basicos-casa"]));
  });

  it("busca por marca, por producto sin tildes y por categoría", () => {
    // Primero los que llevan la marca en el nombre.
    expect(search("anker", "tecnologia")).toEqual(["p-anker-nano-ii-65w", "p-anker-zolo-20000", "p-soundcore-p31i"]);
    expect(search("CAMARA")).toEqual(["p-tapo-c200"]);
    expect(search("hogar")).toEqual(expect.arrayContaining(filterFavorites(favs, { ...all, group: "hogar" }).map((f) => f.productId)));
    expect(search("xyzxyz")).toEqual([]);
  });

  it("ordena por recomendados y por nombre", () => {
    expect(filterFavorites([...favs].reverse(), all).map((f) => f.id)).toEqual(favs.map((f) => f.id));
    const names = filterFavorites(favs, { ...all, sort: "name" }).map((f) => f.product.name);
    expect(names[0]).toBe("Ariel PODS Todo en 1 (pack de 4)");
    expect(names).toHaveLength(favs.length);
  });

  it("ofrece «Incorporación reciente» solo con fechas distintas", () => {
    const keys = (items: typeof favs) => availableFavoriteSorts(items).map((o) => o.value);
    expect(keys(favs.map((f) => ({ ...f, publishedAt: "2026-12-20T09:00:00+01:00" })))).toEqual(["recommended", "name"]);
    const added = favs.map((f, i) => (i === 5 ? { ...f, publishedAt: "2026-12-22T09:00:00+01:00" } : f));
    expect(keys(added)).toEqual(["recommended", "name", "recent"]);
    expect(filterFavorites(added, { ...all, sort: "recent" })[0].id).toBe(favs[5].id);
  });

  it("los filtros se escriben en la URL y se vuelven a leer", () => {
    const f = { query: "crema", group: "belleza", sort: "name", source: "telegram" } as const;
    expect(favoriteFiltersFromParams(new URLSearchParams(favoriteFiltersToParams(f).toString()))).toEqual(f);
    expect(favoriteFiltersToParams(all, new URLSearchParams("q=x&orden=name&utm_source=a")).toString()).toBe("utm_source=a");
    expect(favoriteFiltersFromParams(new URLSearchParams("categoria=constructor&orden=discount"))).toEqual(all);
  });
});

describe("origen de los favoritos", () => {
  const mixed = favs.map((f, i) => (i < 3 ? { ...f, origin: i ? ("users" as const) : ("channel" as const) } : f));

  it("separa los elegidos de los que llegan por Telegram", () => {
    expect(filterFavorites(mixed, { ...all, source: "telegram" })).toHaveLength(3);
    expect(filterFavorites(mixed, { ...all, source: "own" })).toHaveLength(favs.length - 3);
  });

  it("solo se ofrece si hay de los dos", () => {
    expect(favoriteSources(mixed)).toHaveLength(3);
    expect(favoriteSources(favs)).toEqual([]);
    expect(favoriteSources(mixed.slice(0, 3))).toEqual([]);
  });
});

describe("contadores por categoría", () => {
  it("coinciden con el catálogo filtrado", () => {
    const counts = countByGroup(favs);
    for (const g of categoryGroups) {
      const list = filterFavorites(favs, { ...all, group: g.id });
      expect(list).toHaveLength(counts[g.id] ?? 0);
      expect(list.every((f) => g.categories.includes(f.categoryId))).toBe(true);
    }
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(favs.length);
  });

  it("un producto que está en las dos secciones cuenta una vez", () => {
    const both = favs.filter((f) => deals.some((d) => d.productId === f.productId));
    expect(both.map((f) => f.productId)).toContain("p-tapo-c200");
    const total = Object.values(countByGroup([...favs, ...deals])).reduce((a, b) => a + b, 0);
    expect(total).toBe(favs.length + deals.length - both.length);
  });
});

describe("Favoritos y Chollos son independientes", () => {
  it("comparten la misma ficha y no hay favoritos repetidos", () => {
    const fav = favs.find((f) => f.productId === "p-tapo-c200")!;
    const deal = deals.find((d) => d.productId === "p-tapo-c200")!;
    expect(deal.product).toEqual(fav.product);
    expect(new Set(favorites.map((f) => f.productId)).size).toBe(favorites.length);
  });

  it("retirar una oferta no quita el producto de Favoritos", async () => {
    vi.resetModules();
    vi.doMock("@/data/deals", async (original) => {
      const m = await original<typeof import("@/data/deals")>();
      return { deals: m.deals.map((d) => ({ ...d, status: "expired" })) };
    });
    const repo = await import("@/lib/repository");
    expect(await repo.getDeals()).toHaveLength(0);
    expect((await repo.getFavorites()).map((f) => f.id)).toEqual(favs.map((f) => f.id));
  });

  it("archivar un favorito no toca sus ofertas", async () => {
    vi.resetModules();
    vi.doMock("@/data/favorites", async (original) => {
      const m = await original<typeof import("@/data/favorites")>();
      return { favorites: m.favorites.map((f) => (f.productId === "p-tapo-c200" ? { ...f, status: "archived" } : f)) };
    });
    const repo = await import("@/lib/repository");
    expect((await repo.getFavorites()).some((f) => f.productId === "p-tapo-c200")).toBe(false);
    expect((await repo.getDeals()).map((d) => d.id)).toEqual(deals.map((d) => d.id));
  });
});

describe("tarjeta de un favorito", () => {
  const checked = "2026-12-21T10:00:00Z";
  const at = (hours: number) => Date.parse(checked) + hours * 3_600_000;
  const item = { title: "Tapo C200", price: 24.95, previousPrice: 39.99, available: true, checkedAt: checked };
  const fav = favs.find((f) => f.productId === "p-tapo-c200")!;
  const verified = deals.map((d) => ({ ...d, pricing: { ...currentPrice(item)!, previousPrice: 39.99, discountPercent: 38 } }));
  const html = (f: Parameters<typeof favoriteListing>[0], now: number | null) => {
    clock.now = now;
    return renderToStaticMarkup(<ProductCard item={favoriteListing(f)} media="tile" />);
  };

  it("sin datos de Amazon no enseña precio ni oferta, y enlaza al producto correcto", () => {
    const out = html(withOffers([fav], deals)[0], at(1));
    expect(out).toContain(`href="https://www.amazon.es/dp/${fav.product.asin}"`);
    expect(out).not.toContain("€");
    expect(out).not.toContain("También en Chollos");
  });

  it("indica la oferta solo mientras está verificada", () => {
    const f = withOffers([fav], verified)[0];
    expect(html(f, at(1))).toContain("También en Chollos");
    expect(html(f, at(25))).not.toContain("También en Chollos");
    expect(html(f, null)).not.toContain("También en Chollos");
  });

  it("enseña el precio vigente, sin precio anterior ni descuento", () => {
    const f = { ...fav, pricing: currentPrice(item) };
    expect(html(f, at(1))).toContain("24,95");
    expect(html(f, at(1))).not.toMatch(/39,99|38 %/);
    expect(html(f, at(25))).not.toContain("24,95");
    expect(currentPrice({ ...item, available: false })).toBeNull();
  });
});

describe("favorito llegado de Telegram", () => {
  const text = (description: string) => favoriteListing({ ...favs[0], origin: "users", product: { ...favs[0].product, description } }).text;

  it("no repite en la tarjeta lo que ya dice su etiqueta, pero respeta una descripción escrita a mano", () => {
    expect(text("Lo ha propuesto una persona de nuestro grupo de Telegram. Consulta en Amazon su precio, sus características y las opiniones.")).toBe("");
    expect(text("Cafetera italiana de acero para seis tazas.")).toBe("Cafetera italiana de acero para seis tazas.");
  });
});

describe("fila y tarjeta de un chollo", () => {
  const marked = withFavorites(deals, favs);
  const render = (d: Parameters<typeof dealListing>[0]) => [ProductRow, ProductCard].map((View) => renderToStaticMarkup(<View item={dealListing(d)} />));

  it("sin comprobar, dice «Sin verificar» y no enseña ningún precio", () => {
    const d = marked[0];
    for (const out of render({ ...d, pricing: { ...d.pricing, price: null, previousPrice: null, discountPercent: null, verifiedAt: null } })) {
      expect(out).toContain("Sin verificar");
      expect(out).toContain("Publicado el");
      expect(out).not.toContain("El precio y la disponibilidad pueden cambiar.");
      expect(out).not.toMatch(/€|\d %/);
    }
  });

  it("con precio, avisa de que puede cambiar", () => {
    const d = marked[0];
    for (const out of render({ ...d, pricing: { ...d.pricing, price: 12 } })) expect(out).toContain("El precio y la disponibilidad pueden cambiar.");
  });

  it("enlaza a Favoritos solo si el producto está en el catálogo", () => {
    expect(marked.filter((d) => d.inFavorites).map((d) => d.productId)).toEqual(["p-tapo-c200"]);
    for (const d of marked) for (const out of render(d)) expect(out.includes("También en Favoritos")).toBe(d.inFavorites);
  });
});

describe("portada", () => {
  it("no repite productos y no llama verificados a los que no lo están", async () => {
    const home = await getHomeSelection();
    const ids = [...home.homeDeals, ...home.homeFavorites].map((x) => x.productId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(home.homeFavorites).toHaveLength(6);
    expect(new Set(home.homeFavorites.map((f) => f.categoryId)).size).toBe(6);
    expect(home.dealsVerified).toBe(false);
  });
});

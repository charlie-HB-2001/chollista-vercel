import { describe, expect, it } from "vitest";
import { defaultFilters, filterDeals, filterFavorites } from "@/lib/deal-filters";
import { getDeals, getFavorites } from "@/lib/repository";
import { withDealFilterFields, withFavoriteFilterFields } from "@/lib/search-index";

// Los precios reales no están verificados y no tienen descuento: aquí se fija uno para probar los filtros.
const discounts: Record<string, number> = { "deal-2026-12-14-tapo-c200": 38, "deal-2026-12-14-little-live-pets-mango": 42, "deal-2026-12-20-mizon-colageno": 59 };
const items = (await getDeals()).map(withDealFilterFields).map((d) => ({ ...d, discountPercent: discounts[d.id] }));
const favs = (await getFavorites()).map(withFavoriteFilterFields);
const ids = (r: { id: string }[]) => r.map((x) => x.id);

describe("filterDeals", () => {
  it("ordena por más recientes por defecto", () => {
    expect(ids(filterDeals(items, defaultFilters))).toEqual([
      "deal-2026-12-20-mizon-colageno",
      "deal-2026-12-14-little-live-pets-mango",
      "deal-2026-12-14-tapo-c200",
    ]);
  });

  it("busca por nombre, sin tildes ni mayúsculas", () => {
    expect(ids(filterDeals(items, { ...defaultFilters, query: "CAMARA" }))).toEqual(["deal-2026-12-14-tapo-c200"]);
  });

  it("busca por marca y por palabras de la descripción", () => {
    expect(ids(filterDeals(items, { ...defaultFilters, query: "mizon" }))).toEqual(["deal-2026-12-20-mizon-colageno"]);
    expect(ids(filterDeals(items, { ...defaultFilters, query: "colágeno marino" }))).toEqual(["deal-2026-12-20-mizon-colageno"]);
  });

  it("combina categoría, búsqueda y orden", () => {
    const r = filterDeals(items, { ...defaultFilters, query: "cámara", group: "tecnologia", sort: "discount" });
    expect(ids(r)).toEqual(["deal-2026-12-14-tapo-c200"]);
    expect(filterDeals(items, { ...defaultFilters, query: "cámara", group: "belleza" })).toHaveLength(0);
  });

  it("filtra por descuento mínimo", () => {
    expect(filterDeals(items, { ...defaultFilters, discount: "50" }).map((d) => d.discountPercent)).toEqual([59]);
    expect(filterDeals(items, { ...defaultFilters, discount: "30" })).toHaveLength(3);
  });

  it("filtra por rango de precio", () => {
    expect(filterDeals(items, { ...defaultFilters, price: "lt20" }).map((d) => d.price)).toEqual([12.43]);
    expect(filterDeals(items, { ...defaultFilters, price: "20-50", sort: "price-asc" }).map((d) => d.price)).toEqual([24.95, 28.73]);
    expect(filterDeals(items, { ...defaultFilters, price: "gt50" })).toHaveLength(0);
  });

  it("ordena por descuento y por precio", () => {
    expect(filterDeals(items, { ...defaultFilters, sort: "discount" }).map((d) => d.discountPercent)).toEqual([59, 42, 38]);
    expect(filterDeals(items, { ...defaultFilters, sort: "price-asc" }).map((d) => d.price)).toEqual([12.43, 24.95, 28.73]);
    expect(filterDeals(items, { ...defaultFilters, sort: "price-desc" }).map((d) => d.price)).toEqual([28.73, 24.95, 12.43]);
  });
});

describe("filterFavorites", () => {
  it("«Hogar» agrupa Limpieza y hogar con Básicos de casa", () => {
    expect(filterFavorites(favs, { query: "", group: "hogar" })).toHaveLength(14);
  });

  it("busca por marca dentro de una categoría", () => {
    expect(filterFavorites(favs, { query: "anker", group: "tecnologia" }).map((f) => f.productId)).toEqual([
      "p-soundcore-p31i",
      "p-anker-nano-ii-65w",
      "p-anker-zolo-20000",
    ]);
  });

  it("todos los favoritos pertenecen a un grupo del menú", () => {
    expect(favs.every((f) => f.groupId !== null)).toBe(true);
  });
});

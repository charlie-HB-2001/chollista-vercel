import { describe, expect, it } from "vitest";
import {
  applicableFilters,
  availableSorts,
  defaultFilters,
  filterAvailability,
  filterDeals,
  filterFavorites,
  filtersFromParams,
  filtersToParams,
  verifiedFields,
  type DealFilterState,
} from "@/lib/deal-filters";
import { getDeals, getFavorites } from "@/lib/repository";
import { withDealFilterFields, withFavoriteFilterFields } from "@/lib/search-index";

// Los precios reales no están verificados y no tienen descuento: aquí se fija uno para probar los filtros.
const discounts: Record<string, number> = { "deal-2026-12-14-tapo-c200": 38, "deal-2026-12-14-little-live-pets-mango": 42, "deal-2026-12-20-mizon-colageno": 59 };
const deals = (await getDeals()).map(withDealFilterFields);
const items = deals.map((d) => ({ ...d, price: d.pricing.price, discountPercent: discounts[d.id], priceState: "verified" as const }));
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

  it("el descuento mínimo incluye el propio valor", () => {
    const half = items.map((d) => ({ ...d, discountPercent: 50 }));
    expect(filterDeals(half, { ...defaultFilters, discount: "50" })).toHaveLength(3);
  });

  it("combina categoría y rango de precio", () => {
    expect(ids(filterDeals(items, { ...defaultFilters, group: "tecnologia", price: "20-50" }))).toEqual(["deal-2026-12-14-tapo-c200"]);
    expect(filterDeals(items, { ...defaultFilters, group: "tecnologia", price: "lt20" })).toHaveLength(0);
  });

  it("un chollo sin precio o sin descuento nunca cumple un rango", () => {
    const none = items.map((d) => ({ ...d, price: null, discountPercent: null }));
    for (const price of ["lt20", "20-50", "gt50"] as const) expect(filterDeals(none, { ...defaultFilters, price })).toHaveLength(0);
    for (const discount of ["20", "30", "50"] as const) expect(filterDeals(none, { ...defaultFilters, discount })).toHaveLength(0);
  });

  it("busca por categoría e ignora los signos", () => {
    expect(ids(filterDeals(items, { ...defaultFilters, query: "Tecnología" }))).toEqual(["deal-2026-12-14-tapo-c200"]);
    expect(ids(filterDeals(items, { ...defaultFilters, query: "ninos familia" }))).toEqual(["deal-2026-12-14-little-live-pets-mango"]);
    expect(ids(filterDeals(items, { ...defaultFilters, query: "little live pets - mango" }))).toEqual(["deal-2026-12-14-little-live-pets-mango"]);
  });

  it("no busca en datos internos", () => {
    expect(filterDeals(items, { ...defaultFilters, query: "docx" })).toHaveLength(0);
    expect(filterDeals(items, { ...defaultFilters, query: "mensaje" })).toHaveLength(0);
  });

  it("ordena por el momento real aunque cambie la zona horaria", () => {
    const [a, b] = items;
    const later = { ...a, id: "later", publishedAt: "2026-12-14T09:30:00Z" };
    const earlier = { ...b, id: "earlier", publishedAt: "2026-12-14T10:00:00+01:00" };
    expect(ids(filterDeals([earlier, later], defaultFilters))).toEqual(["later", "earlier"]);
  });

  it("ordena por descuento y por precio", () => {
    expect(filterDeals(items, { ...defaultFilters, sort: "discount" }).map((d) => d.discountPercent)).toEqual([59, 42, 38]);
    expect(filterDeals(items, { ...defaultFilters, sort: "price-asc" }).map((d) => d.price)).toEqual([12.43, 24.95, 28.73]);
    expect(filterDeals(items, { ...defaultFilters, sort: "price-desc" }).map((d) => d.price)).toEqual([28.73, 24.95, 12.43]);
  });
});

describe("datos verificados", () => {
  const checked = "2026-12-21T10:00:00Z";
  const pricing = { currency: "EUR", price: 12, previousPrice: 20, discountPercent: 40, source: "amazon_api", observedAt: checked, verifiedAt: checked } as const;

  it("solo se filtra con precios comprobados hace menos de 24 horas", () => {
    const at = (h: number) => Date.parse(checked) + h * 3_600_000;
    expect(verifiedFields(pricing, at(1))).toEqual({ price: 12, discountPercent: 40, priceState: "verified" });
    expect(verifiedFields(pricing, at(25))).toEqual({ price: null, discountPercent: null, priceState: "stale" });
    expect(verifiedFields({ ...pricing, verifiedAt: null }, at(1))).toEqual({ price: null, discountPercent: null, priceState: "unverified" });
  });

  it("los chollos actuales no activan precio, descuento ni sus órdenes, y siguen visibles", () => {
    const real = deals.map((d) => ({ ...d, ...verifiedFields(d.pricing, Date.now()) }));
    const can = filterAvailability(real);
    expect(can).toEqual({ price: false, discount: false });
    expect(availableSorts(can).map((o) => o.value)).toEqual(["recent"]);
    const f = applicableFilters({ ...defaultFilters, price: "lt20", discount: "50", sort: "discount" }, can);
    expect(filterDeals(real, f)).toHaveLength(deals.length);
    expect(filterDeals(real, { ...f, status: "unverified" })).toHaveLength(deals.length);
    expect(filterDeals(real, { ...f, status: "verified" })).toHaveLength(0);
  });
});

describe("filtros en la URL", () => {
  it("se escriben y se vuelven a leer sin cambios", () => {
    const f: DealFilterState = { query: "cámara wifi", group: "tecnologia", sort: "price-asc", discount: "30", price: "20-50", status: "verified" };
    expect(filtersFromParams(new URLSearchParams(filtersToParams(f).toString()))).toEqual(f);
  });

  it("omite los valores por defecto y conserva los demás parámetros", () => {
    expect(filtersToParams(defaultFilters, new URLSearchParams("q=x&categoria=cocina&utm_source=telegram")).toString()).toBe("utm_source=telegram");
  });

  it("ignora los valores desconocidos", () => {
    expect(filtersFromParams(new URLSearchParams("categoria=constructor&orden=x&precio=1&descuento=99&estado=activo"))).toEqual(defaultFilters);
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

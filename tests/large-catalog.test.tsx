import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FavoritesExplorer } from "@/components/favorites-explorer";
import { getFavorites } from "@/lib/repository";
import { withFavoriteFilterFields } from "@/lib/search-index";

const base = (await getFavorites())[0];
const many = Array.from({ length: 300 }, (_, i) =>
  withFavoriteFilterFields({ ...base, id: `f${i}`, productId: `p${i}`, origin: "users", product: { ...base.product, id: `p${i}`, slug: `p${i}`, description: "Lo ha propuesto una persona de nuestro grupo de Telegram." } }),
);
const render = (urlQuery: string) => renderToStaticMarkup(<FavoritesExplorer items={many} urlQuery={urlQuery} />);
const cards = (html: string) => new Set(html.match(/href="\/producto\/p\d+"/g)).size;

it("sin filtros enseña los primeros de cada categoría y cómo ver el resto", () => {
  const html = render("");
  expect(cards(html)).toBe(12);
  expect(html).toContain("Ver los 300 de");
  expect(html).toMatch(/300(<[^>]*>|\s)*productos/);
});

it("una categoría larga se enseña por partes", () => {
  const html = render(`categoria=${many[0].groupId}`);
  expect(cards(html)).toBe(48);
  expect(html).toContain("de 252 que quedan");
});

it("«Otros» tiene su filtro cuando hay productos sin categoría propia", () => {
  const other: typeof many = many.map((f) => ({ ...f, groupId: null, categoryId: "otros" }));
  const html = (urlQuery: string, items = other) => renderToStaticMarkup(<FavoritesExplorer items={items} urlQuery={urlQuery} />);
  expect(html("")).toContain("Ver los 300 de Otros");
  expect(cards(html("categoria=otros"))).toBe(48);
  expect(html("", many)).not.toContain("Otros");
});

it("el texto repetido de Telegram no cuenta para buscar, y el de los elegidos sí", () => {
  expect(many[0].searchText).not.toContain("telegram");
  expect(withFavoriteFilterFields({ ...base, origin: undefined, product: { ...base.product, description: "Con radar trasero" } }).searchText).toContain("radar");
});

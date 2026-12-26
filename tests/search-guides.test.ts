import { expect, it } from "vitest";
import { guides } from "@/data/guides";
import { tools } from "@/data/tools";
import { createSearch } from "@/lib/search";
import { getSearchIndex } from "@/lib/search-index";
import { readingPath } from "@/lib/site";

const items = (await getSearchIndex()).filter((i) => i.kind === "guide");
const find = (query: string) => {
  const search = createSearch(query, items.map((i) => i.searchText));
  return search.approximate ? [] : items.filter((i) => search.matches(i.searchText)).map((i) => i.slug);
};

it("el índice del buscador trae todas las guías", () => {
  expect(items.filter((i) => !i.path).map((i) => i.slug)).toEqual(guides.map((g) => g.slug));
});

it("una guía sale por lo que se pregunta, no por cualquier palabra", () => {
  expect(find("calefactor")).toEqual(["cuanto-consume-un-calefactor", "potencia-por-metro-cuadrado"]);
  expect(find("lavavajillas")).toContain("pastillas-lavavajillas-o-gel");
  expect(find("toallitas")).toEqual(["toallitas-inodoro"]);
  expect(find("mandolina")).toEqual([]);
});

it("«Ideas para Reyes» sale al buscar regalos, y lleva a su página", () => {
  for (const query of ["regalo", "Regalos", "regalar", "reyes", "Reyes Magos", "regalo para niños", "regalos de reyes", "regalo para mi madre", "Navidad", "papá noel", "amigo invisible"]) {
    expect(find(query), query).toContain("ideas-para-reyes");
  }
  const page = items.find((i) => i.slug === "ideas-para-reyes")!;
  expect(readingPath(page)).toBe("/ideas-para-reyes");
  expect(readingPath(items[0])).toBe(`/guias/${items[0].slug}`);
});

it("«Ideas para Reyes» no se cuela en otras búsquedas", () => {
  for (const query of ["cocina", "hogar", "móvil", "crema", "batería", "juguetes"]) {
    expect(find(query), query).not.toContain("ideas-para-reyes");
  }
});

it("cada herramienta sale por lo que hace, y no al buscar un producto", () => {
  const expected = { "consumo eléctrico": "consumo-electrico", kwh: "consumo-electrico", "frigorías": "potencia-por-metro-cuadrado", "amigo invisible": "amigo-invisible", sorteo: "amigo-invisible", "precio por unidad": "precio-por-unidad" };
  for (const [query, slug] of Object.entries(expected)) expect(find(query), query).toContain(slug);
  expect(find("calculadora")).toEqual(["consumo-electrico", "potencia-por-metro-cuadrado", "precio-por-unidad"]);
  for (const query of ["detergente", "batería", "crema"]) for (const { slug } of tools) expect(find(query), query).not.toContain(slug);
});

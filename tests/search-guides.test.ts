import { expect, it } from "vitest";
import { guides } from "@/data/guides";
import { createSearch } from "@/lib/search";
import { getSearchIndex } from "@/lib/search-index";

const items = (await getSearchIndex()).filter((i) => i.kind === "guide");
const find = (query: string) => {
  const search = createSearch(query, items.map((i) => i.searchText));
  return search.approximate ? [] : items.filter((i) => search.matches(i.searchText)).map((i) => i.slug);
};

it("el índice del buscador trae todas las guías", () => {
  expect(items.map((i) => i.slug)).toEqual(guides.map((g) => g.slug));
});

it("una guía sale por lo que se pregunta, no por cualquier palabra", () => {
  expect(find("calefactor")).toEqual(["cuanto-consume-un-calefactor"]);
  expect(find("lavavajillas")).toContain("pastillas-lavavajillas-o-gel");
  expect(find("toallitas")).toEqual(["toallitas-inodoro"]);
  expect(find("mandolina")).toEqual([]);
});

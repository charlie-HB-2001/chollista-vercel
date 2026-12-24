import { describe, expect, it } from "vitest";
import { buildSearchText } from "@/lib/deal-filters";
import { byRelevance, createSearch, editDistance, sound } from "@/lib/search";
import { products } from "@/data/products";

const items = products.map((p) => ({ title: p.name, searchText: buildSearchText([p.name, p.brand, p.description, ...p.keywords]) }));
const find = (query: string) => {
  const search = createSearch(query, items.map((i) => i.searchText));
  return { approximate: search.approximate, names: byRelevance(items.filter((i) => search.matches(i.searchText)), search).map((i) => i.title) };
};

describe("buscador", () => {
  it("encuentra lo mismo con tildes, sin ellas, en plural y con palabras de relleno", () => {
    for (const q of ["cámara", "camara", "cámaras", "la cámara"]) {
      expect(find(q).names[0], q).toBe("Cámara de vigilancia Tapo C200");
      expect(find(q).approximate, q).toBe(false);
    }
    expect(find("soporte para el móvil").names).toContain("Soporte de móvil para el coche");
  });

  it.each([
    ["cascos bluetooth", "Auriculares Soundcore P31i"],
    ["estufa", "Calefactor ReadyWarm 1500"],
    ["friegaplatos", "Finish Ultimate Infinity Shine (100)"],
    ["tupper", "Porta embutidos (set de 4)"],
  ])("entiende el sinónimo «%s»", (query, name) => {
    expect(find(query).names).toContain(name);
    expect(find(query).approximate).toBe(false);
  });

  it.each([
    ["auricualres", "Auriculares Soundcore P31i"],
    ["cafetra", "Cafetera Luxe Pro 3 en 1"],
    ["ijienico", "Papel higiénico Nicky Ultrasoft"],
    ["afeitadira", "OneBlade 360"],
    ["cepiyo", "Cepillo eléctrico iO 9"],
    ["soundcor p31", "Auriculares Soundcore P31i"],
  ])("perdona la errata «%s» y lo avisa", (query, name) => {
    expect(find(query).names).toContain(name);
    if (query !== "soundcor p31") expect(find(query).approximate).toBe(true);
  });

  it("una búsqueda bien escrita no trae parecidos", () => {
    const { names, approximate } = find("crema");
    expect(approximate).toBe(false);
    for (const name of names) expect(items.find((i) => i.title === name)!.searchText).toContain("crema");
  });

  it("no inventa resultados", () => {
    for (const q of ["zzzzzz", "bicicleta", "cafetera zzzzzz"]) expect(find(q).names, q).toEqual([]);
  });

  it("pone antes lo que lleva la palabra en el nombre", () => {
    expect(find("cepillo").names[0]).toMatch(/^Cepillo/);
    expect(find("coche").names[0]).toMatch(/coche/);
  });

  it("sin búsqueda lo deja pasar todo, en su orden", () => {
    expect(find("").names).toHaveLength(items.length);
    expect(find("  -  ").names).toEqual(items.map((i) => i.title));
  });

  it("mide erratas y sonidos", () => {
    expect(editDistance("casa", "caas", 2)).toBe(1);
    expect(editDistance("casa", "mesas", 1)).toBe(2);
    expect(sound("vaca")).toBe(sound("baca"));
    expect(sound("chico")).not.toBe(sound("cico"));
  });
});

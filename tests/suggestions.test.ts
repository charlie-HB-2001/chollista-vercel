import { beforeAll, describe, expect, it } from "vitest";
import { getSearchIndex, type SearchItem } from "@/lib/search-index";
import { suggestionsFor, wordsInPath } from "@/lib/suggestions";

let index: SearchItem[];
beforeAll(async () => {
  index = await getSearchIndex();
});
const titles = (query: string) => suggestionsFor(query, index).map((i) => i.title);

describe("qué proponer cuando una búsqueda no da nada", () => {
  it("lo que coincide en el resto de la web", () => {
    expect(titles("cuchillos arcos")[0]).toMatch(/cuchillos/i);
  });

  it("si no coincide todo, lo que tenga alguna palabra", () => {
    expect(titles("cuchillos de titanio")[0]).toMatch(/cuchillos/i);
  });

  it("no repite un producto que está en Chollos y en Favoritos, ni pasa de cuatro", () => {
    for (const query of ["hogar", "crema", "aspiradora"]) {
      const found = suggestionsFor(query, index);
      const ids = found.filter((i) => i.kind !== "guide").map((i) => i.productId);
      expect(found.length).toBeLessThanOrEqual(4);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("nada si nada se parece", () => {
    expect(titles("bicicleta")).toEqual([]);
    // «esto» aparece dentro de «gestos», que no tiene nada que ver.
    expect(titles("no existe esto")).toEqual([]);
    expect(titles("")).toEqual([]);
    expect(titles("   ")).toEqual([]);
  });

  it("saca las palabras de una dirección, también si está mal escrita", () => {
    expect(wordsInPath("/producto/arcos-cuchillos-6")).toBe("arcos cuchillos 6");
    expect(wordsInPath("/")).toBe("");
    expect(wordsInPath("/producto/%E0%A4%A")).toBe("");
  });
});

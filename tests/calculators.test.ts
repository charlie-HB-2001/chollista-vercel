import { describe, expect, it } from "vitest";
import { comparePacks, consumption, parseNumber } from "@/lib/calculators";

describe("calculadoras", () => {
  it("lee los números como se escriben en España", () => {
    expect(["1.500", "12,99", "12.99", "0.150", "1.234,5", " 20 € ", "0,15"].map(parseNumber)).toEqual([1500, 12.99, 12.99, 0.15, 1234.5, 20, 0.15]);
    expect(["", "abc", "-3", "1,2,3", "1e5", "."].map(parseNumber)).toEqual([null, null, null, null, null, null]);
  });

  it("ordena los envases por precio por unidad y pasa por alto los incompletos", () => {
    const results = comparePacks([
      { name: "A", price: "9", units: "30" },
      { name: "B", price: "20", units: "100" },
      { name: "C", price: "5", units: "0" },
    ]);
    expect(results.map((r) => [r.name, r.perUnit, Math.round(r.extra)])).toEqual([["B", 0.2, 0], ["A", 0.3, 50]]);
    expect(comparePacks([{ name: "A", price: "", units: "" }])).toEqual([]);
  });

  it("calcula lo mismo que la tabla de la guía del calefactor", () => {
    expect(consumption("1.500", "4")?.month).toBe(180);
    expect(consumption("1500", "25")).toBeNull();
    expect(consumption("", "4")).toBeNull();
  });
});

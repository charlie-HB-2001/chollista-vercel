import { describe, expect, it } from "vitest";
import { comparePacks, consumption, coolingPower, heatingPower, parseNumber, usage } from "@/lib/calculators";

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

  it("pasa de gramos a kilos", () => {
    expect(comparePacks([{ name: "A", price: "3", units: "750" }], 1000)[0].perUnit).toBe(4);
  });

  it("usa la etiqueta energética de lavadoras y neveras", () => {
    expect(usage({ kind: "cycles", per100: "70", perWeek: "7" })?.month).toBeCloseTo(21);
    expect(usage({ kind: "year", perYear: "365" })).toEqual({ month: 30, year: 365 });
    expect(usage({ kind: "cycles", per100: "", perWeek: "7" })).toBeNull();
  });

  it("da la potencia del ejemplo de la OCU y aplica sus correcciones", () => {
    expect(coolingPower("40", "2,5", "normal", 2, false)?.watts).toBe(4500);
    expect(coolingPower("40", "2,5", "sombra", 2, false)?.watts).toBe(4050);
    // 4.500 W + 2 personas de más × 600 BTU + 4.000 BTU de la cocina
    expect(coolingPower("40", "2,5", "normal", 4, true)?.watts).toBe(6000);
    expect(coolingPower("", "2,5", "normal", 2, false)).toBeNull();
  });

  it("da la calefacción de los ejemplos de Repsol", () => {
    expect(heatingPower("25", "2,5", "medio")).toEqual([2500, 2500]);
    expect(heatingPower("15", "3", "bueno")).toEqual([1100, 1450]);
  });
});

import { describe, expect, it } from "vitest";
import { brandFinder, brandInName } from "@/lib/admin/brands";

describe("marca que aparece en el nombre", () => {
  const find = brandFinder(["Chilly's", "TP-Link Tapo", "Pronto", null, "L'Oréal Paris"]);

  it("la reconoce con otra escritura y la devuelve como está en el catálogo", () => {
    expect(find("Botella CHILLYS 500 ml")).toBe("Chilly's");
    expect(find("Sérum L’Oréal Paris Revitalift")).toBe("L'Oréal Paris");
    expect(find("Freidora COSORI 5,5 L")).toBe("Cosori");
  });

  it("prefiere la marca más completa y la que sale antes", () => {
    expect(find("Cámara TP Link Tapo C200")).toBe("TP-Link Tapo");
    expect(find("Bombilla Philips Hue White")).toBe("Philips Hue");
    expect(find("Funda Ugreen Samsung Galaxy")).toBe("Ugreen");
  });

  it("no confunde un accesorio ni una palabra corriente con la marca", () => {
    expect(find("Correa para Garmin Forerunner")).toBeNull();
    expect(find("Cable compatible con Samsung")).toBeNull();
    expect(find("Plumero listo muy pronto")).toBeNull();
    expect(find("Pronto plumero con recambios")).toBe("Pronto");
    expect(find("Taza Ninjago")).toBeNull();
  });

  it("sin que la revise nadie solo da la que es segura", () => {
    const names: [string, string | null][] = [
      ["Mahou Clásica, Cerveza Lager Dorada", "Mahou"],
      ["El Aguila Dorada Cerveza Lager Especial Pack Lata", "El Águila"],
      ["HP LaserJet M110w 7MD66F", "HP"],
      ["Lee Legendary Jeans Worn Hombre", "Lee"],
      ["Freidora de aire Cosori", "Cosori"],
      ["Niño que lee libros", null],
      ["Puzzle de la Alhambra de Granada", null],
      ["Funda de silicona para iPhone, Samsung y Xiaomi", null],
      ["Cabezales de recambio Oral-B", null],
      ["Zapatillas Invierno Pantuflas", null],
    ];
    expect(names.map(([n]) => [n, brandInName(n)])).toEqual(names);
  });
});

import { describe, expect, it } from "vitest";
import { linkedAsins, saysEnded, suggestProducts } from "@/lib/telegram/suggest";

const catalog = [
  { id: "camara", name: "Cámara de vigilancia WiFi Tapo C200", brand: "TP-Link" },
  { id: "auriculares", name: "Auriculares inalámbricos Soundcore P31i", brand: "Soundcore" },
  { id: "cepillo", name: "Cepillo de dientes eléctrico recargable", brand: "Oral-B" },
  { id: "enchufe", name: "Enchufe inteligente WiFi Tapo P110", brand: "TP-Link" },
];
const ids = (text: string) => suggestProducts(text, catalog).map((p) => p.id);

describe("ayudas de la cola de revisión", () => {
  it("saca los ASIN de las fichas y deja fuera acortados y otras tiendas", () => {
    expect(linkedAsins(["https://www.amazon.es/dp/B07XLML2YS?tag=otro-21", "https://www.amazon.es/algo/dp/B07XLML2YS", "https://amzn.to/abc", "https://www.amazon.com/dp/B07XLML2YT"])).toEqual(["B07XLML2YS"]);
  });

  it("propone primero el producto más parecido", () => {
    expect(ids("🔥 Camara TAPO C200 WiFi a 19,99€ https://amzn.to/x")).toEqual(["camara", "enchufe"]);
    expect(ids("Auricular inalámbrico soundcore P31i")[0]).toBe("auriculares");
  });

  it("no propone nada por una sola palabra, por el precio ni por lo que lleve el enlace", () => {
    expect(ids("Altavoz WiFi en oferta a 20 euros")).toEqual([]);
    expect(ids("Mira https://example.com/camara-tapo-c200-wifi")).toEqual([]);
    expect(ids("")).toEqual([]);
  });

  it("reconoce que la oferta se ha acabado, pero no las frases parecidas", () => {
    for (const text of ["❌ AGOTADO ❌ Cámara", "Oferta terminada", "Ya no está disponible", "Chollo caducado"]) expect(saysEnded(text), text).toBe(true);
    for (const text of ["Hasta agotar existencias", "¡Casi agotado, corre!", "Antes de que se agote", "Todavía no está agotado", "Oferta de hoy"]) expect(saysEnded(text), text).toBe(false);
  });
});

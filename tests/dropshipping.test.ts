import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { assess, brandAnswer, isUnbranded, nameSigns, POINTS, priceRatio, readProductLink, searchWords, type Answers } from "@/lib/dropshipping";

const ASIN = "B0ABCDEF12";
const worst: Answers = { seller: "otra", shipper: "vendedor", delivery: "lento", address: "no-consta", brand: "desconocida", reviews: "raras", since: "reciente" };

describe("enlace pegado", () => {
  it("saca la referencia y el nombre de un enlace largo, con o sin https", () => {
    for (const link of [`https://www.amazon.es/Cafetera-Philips/dp/${ASIN}/ref=sr_1_1?tag=x-21`, `www.amazon.es/Cafetera-Philips/dp/${ASIN}`, `https://www.amazon.es/-/es/Cafetera-Philips/dp/${ASIN}`])
      expect(readProductLink(link), link).toEqual({ ok: true, asin: ASIN, name: "Cafetera Philips", short: false });
  });
  it("de un enlace corto toma el nombre que lo acompaña, si lo hay", () => {
    expect(readProductLink("https://amzn.eu/d/abc123")).toEqual({ ok: true, asin: null, name: "", short: true });
    expect(readProductLink("Cafetera Philips 2200\nhttps://amzn.eu/d/abc123")).toMatchObject({ name: "Cafetera Philips 2200" });
  });
  it("no da la referencia de otro país: el botón llevaría a otro producto", () => {
    expect(readProductLink(`https://www.amazon.de/dp/${ASIN}`)).toMatchObject({ ok: true, asin: null });
  });
  it("rechaza lo que no es Amazon, aunque lo parezca, y lo que no es un producto", () => {
    for (const link of [`https://amazon.es.ofertas.example/dp/${ASIN}`, `https://amazon.shop/dp/${ASIN}`, `https://www.amazon.es@malo.example/dp/${ASIN}`, "hola"]) expect(readProductLink(link), link).toEqual({ ok: false, problem: "not-amazon" });
    expect(readProductLink("https://www.amazon.es/gp/bestsellers")).toEqual({ ok: false, problem: "not-product" });
    expect(readProductLink("  ")).toEqual({ ok: false, problem: "empty" });
  });
  it("no falla con una dirección mal codificada", () => {
    expect(readProductLink(`https://www.amazon.es/%E0%A4%A/dp/${ASIN}`)).toMatchObject({ ok: true, name: "" });
  });
});

describe("nombre", () => {
  it("distingue lo que se vende sin marca de lo que solo lleva la palabra", () => {
    for (const name of ["Genérico Cepillo eléctrico", "Generic LED Strip", "Sin marca, funda de sofá", "Marca: Genérico Lámpara", "No-Name Cable USB", "OEM Cargador 20W"]) expect(isUnbranded(name), name).toBe(true);
    for (const name of ["Cartucho genérico para HP", "Cepillo eléctrico"]) expect(isUnbranded(name), name).toBe(false);
  });
  it("ningún producto del catálogo figura sin marca ni llama la atención", () => {
    for (const p of products) expect(nameSigns(p.name), p.name).toEqual([]);
  });
  it("reconoce la marca y las palabras para buscar", () => {
    expect([brandAnswer("Cafetera Philips 2200"), brandAnswer("Genérico Cepillo"), brandAnswer("Cepillo eléctrico")]).toEqual(["conocida", "desconocida", undefined]);
    expect(searchWords("Genérico Cepillo eléctrico de limpieza para la cocina")).toBe("cepillo electrico limpieza cocina");
  });
});

describe("puntuación", () => {
  it("todas las señales suman 100", () => {
    const { score, verdict, done, total } = assess(worst, "Genérico Cepillo", 4);
    expect([score, verdict, done, total]).toEqual([100, "many", 9, 9]);
  });
  it("no da resultado hasta tener lo imprescindible", () => {
    expect(assess({}, "").verdict).toBeNull();
    expect(assess({ seller: "otra", shipper: "vendedor", delivery: "lento" }).verdict).toBeNull();
    expect(assess({ seller: "otra", shipper: "amazon" }).verdict).toBe("stock");
  });
  it("una tienda pequeña normal tiene pocas señales", () => {
    expect(assess({ seller: "otra", shipper: "vendedor", delivery: "rapido", address: "europa", brand: "desconocida", reviews: "pocas" })).toMatchObject({ verdict: "few", score: 28 });
  });
  it("si lo vende o lo envía Amazon no cuentan el plazo ni la dirección", () => {
    expect(assess({ ...worst, seller: "amazon" }, "Genérico", 4)).toMatchObject({ verdict: "amazon", score: 0, signals: [] });
    const stock = assess({ ...worst, shipper: "amazon" }, "Genérico Cepillo", 4);
    expect(stock.score).toBe(100 - POINTS.shipper - POINTS.delivery.lento - POINTS.address["no-consta"]);
    expect(stock.verdict).toBe("stock");
  });
  it("si vende la propia marca no pasa de 20", () => {
    expect(assess({ ...worst, seller: "marca" }, "", 4)).toMatchObject({ verdict: "brand", score: 20 });
  });
  it("compara precios escritos a la española", () => {
    expect(priceRatio("1.200,50", "600,25")).toBe(2);
    expect(priceRatio("30", "0")).toBeNull();
    expect(priceRatio("30", "")).toBeNull();
  });
});

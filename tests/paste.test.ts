import { describe, expect, it, vi } from "vitest";
import { amazonLinksInText, linksInText, pastedProducts } from "@/lib/telegram/paste";

describe("mensaje pegado", () => {
  it("encuentra las direcciones, con o sin https, y les quita la puntuación", () => {
    expect(linksInText("Mira https://www.amazon.es/dp/B07XLML2YS?tag=x-21. Y (amzn.to/abc), o amazon.es/dp/B07XLML2YS!")).toEqual([
      "https://www.amazon.es/dp/B07XLML2YS?tag=x-21",
      "https://amzn.to/abc",
      "https://amazon.es/dp/B07XLML2YS",
    ]);
  });
  it("no repite ni inventa", () => {
    expect(linksInText("https://amzn.to/a https://amzn.to/a")).toEqual(["https://amzn.to/a"]);
    expect(linksInText("Cámara a 19,99 € en amazon.es hasta hoy")).toEqual([]);
    expect(linksInText("noamzn.to/abc")).toEqual([]);
  });
});

describe("muchos enlaces pegados de una vez", () => {
  const dp = (asin: string, name = "") => `https://www.amazon.es/${name && `${name}/`}dp/${asin}`;
  const never = vi.fn(async () => Promise.reject(new Error("no debería salir a internet")));
  const prepare = (text: string, request: typeof fetch = never) => pastedProducts(amazonLinksInText(text), request);

  it("saca cada producto una sola vez, con el nombre de su dirección", async () => {
    const text = `${dp("B07XLML2YS", "Camara-de-vigilancia")}/ref=x?tag=otra-21\n${dp("B07XLML2YS")}?th=1\n${dp("B0CPMDY8GL", "Peluche-Mango-interactivo")}`;
    expect(await prepare(text)).toEqual({
      products: [{ asin: "B07XLML2YS", name: "Camara de vigilancia" }, { asin: "B0CPMDY8GL", name: "Peluche Mango interactivo" }],
      unknown: [],
    });
  });

  it("separa los enlaces pegados sin espacio, pero no el que va dentro de otro", async () => {
    expect((await prepare(dp("B07XLML2YS") + dp("B0CPMDY8GL"))).products.map((p) => p.asin)).toEqual(["B07XLML2YS", "B0CPMDY8GL"]);
    expect(linksInText("https://bit.ly/x?u=https://ejemplo.com/y")).toEqual(["https://bit.ly/x?u=https://ejemplo.com/y"]);
  });

  it("toma el nombre del texto que va delante o detrás del enlace, nunca el de otro producto", async () => {
    const names = async (text: string) => (await prepare(text)).products.map((p) => p.name);
    expect(await names(`Freidora de aire pequeña 39,99 €\n${dp("B07XLML2YS")}\nBáscula de cocina digital\n${dp("B0CPMDY8GL")}`)).toEqual(["Freidora de aire pequeña", "Báscula de cocina digital"]);
    expect(await names(`${dp("B07XLML2YS")}\nFreidora de aire pequeña\n${dp("B0CPMDY8GL")}\nBáscula de cocina digital`)).toEqual(["Freidora de aire pequeña", "Báscula de cocina digital"]);
    expect(await names(`¡Corred!\n${dp("B07XLML2YS")}`)).toEqual([null]);
  });

  it("averigua todos los cortos, sin límite de cinco, y separa los que no valen", async () => {
    const asin = (i: number) => `B0CORTO0${String(i).padStart(2, "0")}`;
    const request = vi.fn(async (input: string | URL | Request) => {
      const i = Number(/\d+$/.exec(String(input))?.[0]);
      return i < 12 ? new Response(null, { status: 302, headers: { location: `${dp(asin(i))}?tag=otra-21` } }) : new Response(null, { status: 404 });
    });
    const short = Array.from({ length: 13 }, (_, i) => `https://amzn.to/x${i}`);
    const goldbox = "https://www.amazon.es/gp/goldbox?tag=otra-21";
    const { products, unknown } = await prepare([...short, goldbox, "https://ejemplo.com/z"].join("\n"), request);
    expect(products.map((p) => p.asin)).toEqual(Array.from({ length: 12 }, (_, i) => asin(i)));
    expect(unknown).toEqual(["https://amzn.to/x12", goldbox]);
    // Solo se pregunta a los acortadores: nunca se abre Amazon.
    expect(request.mock.calls.every(([url]) => new URL(String(url)).hostname === "amzn.to")).toBe(true);
  });
});

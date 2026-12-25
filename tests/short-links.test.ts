import { describe, expect, it, vi } from "vitest";
import { expandShortLinks, isShortLink, resolveShortLink, resolveShortLinks } from "@/lib/telegram/short-links";

/** Servidor inventado: cada dirección redirige a la que se indica. */
const server = (redirects: Record<string, string>) =>
  vi.fn(async (input: string | URL | Request) => {
    const location = redirects[String(input)];
    return location ? new Response(null, { status: 302, headers: { location } }) : new Response(null, { status: 404 });
  });

describe("enlaces acortados", () => {
  it("lee la ficha en la primera redirección y no llega a pedir nada a Amazon", async () => {
    const request = server({ "https://amzn.to/abc": "https://www.amazon.es/Un-producto/dp/B07XLML2YS?tag=otra-21" });
    expect(await resolveShortLink("http://amzn.to/abc", request)).toBe("B07XLML2YS");
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]).toMatchObject([expect.anything(), { redirect: "manual" }]);
  });

  it("entiende los de amzlink.to, que llevan la dirección final dentro de otra", async () => {
    const final = encodeURIComponent("https://www.amazon.es/Un-producto/dp/B0CPMDY8GL?ref=x&tag=otra-21");
    const request = server({ "https://amzlink.to/az0": `https://r.amzlink.to/?btn_ref=org-1&btn_url=${final}` });
    expect(await resolveShortLink("https://amzlink.to/az0", request)).toBe("B0CPMDY8GL");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("no pregunta a servidores que no conoce, ni aunque redirijan a ellos", async () => {
    const request = server({ "https://amzn.to/abc": "http://169.254.169.254/latest/meta-data", "https://amzn.to/bucle": "https://amzn.to/bucle" });
    for (const link of ["https://tinyurl.com/abc", "http://localhost/x", "https://amzn.to:8080/abc", "https://yo@amzn.to/abc", "https://amzn.to.example.com/abc", "no es un enlace"]) {
      expect(isShortLink(link), link).toBe(false);
      expect(await resolveShortLink(link, request)).toBeNull();
    }
    expect(request).not.toHaveBeenCalled();
    expect(await resolveShortLink("https://amzn.to/abc", request)).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(await resolveShortLink("https://amzn.to/bucle", request)).toBeNull();
    expect(request).toHaveBeenCalledTimes(4);
  });

  it("descarta otras tiendas, páginas que no son fichas y fallos de red", async () => {
    const request = server({ "https://amzn.to/com": "https://www.amazon.com/dp/B07XLML2YS", "https://amzn.to/lista": "https://www.amazon.es/hz/wishlist/x" });
    expect(await resolveShortLinks(["https://amzn.to/com", "https://amzn.to/lista", "https://amzn.to/roto"], request)).toEqual([]);
    expect(await resolveShortLink("https://amzn.to/x", vi.fn(async () => Promise.reject(new Error("sin red"))))).toBeNull();
  });

  it("sigue una cadena de acortadores", async () => {
    const request = server({ "https://bit.ly/x": "https://amzn.to/abc", "https://amzn.to/abc": "https://www.amazon.es/-/es/Un-producto/dp/B07XLML2YS?tag=otra-21" });
    expect(await resolveShortLink("https://bit.ly/x", request)).toBe("B07XLML2YS");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("cambia cada enlace por su ficha limpia, en su sitio, y deja igual el resto", async () => {
    const request = server({ "https://amzn.to/abc": "https://www.amazon.es/dp/B07XLML2YS?tag=otra-21" });
    const others = ["https://amzn.to/roto", "https://ejemplo.com/x", "https://www.amazon.es/dp/B0CPMDY8GL?tag=otra-21"];
    expect(await expandShortLinks(["https://amzn.to/abc", ...others], request)).toEqual(["https://www.amazon.es/dp/B07XLML2YS", ...others]);
  });

  it("no repite productos", async () => {
    const to = "https://www.amazon.es/dp/B07XLML2YS";
    expect(await resolveShortLinks(["https://amzn.to/a", "https://amzn.to/b"], server({ "https://amzn.to/a": to, "https://amzn.to/b": to }))).toEqual(["B07XLML2YS"]);
  });
});

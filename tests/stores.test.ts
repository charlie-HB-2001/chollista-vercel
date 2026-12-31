import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aliexpressProduct, signParams } from "@/lib/aliexpress-api";
import { publicProductUrl } from "@/lib/amazon";
import { awinDestination, awinLink, parseProgrammes, storeOf } from "@/lib/awin";
import { handleGroupMessage, type GroupDeps } from "@/lib/telegram/group";
import { aliexpressStatus, awinStatus } from "@/lib/store-status";
import { readOffer, titleInPath, type Offer, type OfferResult } from "@/lib/telegram/store-link";
import type { GroupMessage } from "@/lib/telegram/update";

vi.mock("@vercel/functions", () => ({ getCache: () => ({ get: async () => null, set: async () => {} }) }));

// Claves, tiendas y respuestas inventadas. Nada sale a la red.
const cred = { appKey: "123", appSecret: "secreto", trackingId: "chollista" };
const promotion = "https://s.click.aliexpress.com/e/_propio";
const programmes = [
  { id: 1001, name: "Tienda Ejemplo ES", displayUrl: "https://www.tienda.example", validDomains: [{ domain: "tienda.example" }, { domain: "*.outlet.example" }] },
  { id: "x", name: "Mal" },
];
const json = (body: unknown) => new Response(JSON.stringify(body));
const productBody = (id: number, title: string) => ({ aliexpress_affiliate_productdetail_get_response: { resp_result: { resp_code: 200, result: { products: { product: [{ product_id: id, product_title: title, promotion_link: promotion }] } } } } });

/** Servidores de mentira: redirecciones de los enlaces cortos y las dos API. */
function net(redirects: Record<string, string>, product: unknown = productBody(1005006123456789, "Lámpara de escritorio LED plegable, 3 colores, táctil")) {
  return vi.fn(async (input: URL | RequestInfo) => {
    const url = String(input);
    if (redirects[url]) return new Response(null, { status: 302, headers: { location: redirects[url] } });
    if (url.startsWith("https://api-sg.aliexpress.com/")) return json(product);
    if (url.startsWith("https://api.awin.com/")) return json(programmes);
    throw new Error(`No se esperaba abrir ${url}`);
  });
}

describe("API de AliExpress", () => {
  it("firma los parámetros ordenados por nombre", () => {
    expect(signParams({ b: "2", a: "1" }, "secreto")).toBe(signParams({ a: "1", b: "2" }, "secreto"));
    // Valor calculado aparte: printf a1b2 | openssl dgst -sha256 -hmac secreto
    expect(signParams({ b: "2", a: "1" }, "secreto")).toBe("52CB224405CE96EF0DCFC5EEFDF0A349B2F2636E6AD7D116A256619E59C940BD");
  });

  it("devuelve el título y nuestro enlace, y nunca envía la clave secreta", async () => {
    const request = net({});
    expect(await aliexpressProduct("1005006123456789", cred, request)).toMatchObject({ affiliateUrl: promotion });
    const body = String((request.mock.calls[0] as unknown[])[1] && ((request.mock.calls[0] as unknown[])[1] as RequestInit).body);
    expect(body).toContain("tracking_id=chollista");
    expect(body).not.toContain("secreto");
  });

  it("distingue un producto fuera del programa de un fallo", async () => {
    expect(await aliexpressProduct("1", cred, net({}))).toBeNull();
    await expect(aliexpressProduct("1", cred, net({}, { error_response: { code: "IncompleteSignature", msg: "mal" } }))).rejects.toThrow(/IncompleteSignature/);
    await expect(aliexpressProduct("1", cred, net({}, {}))).rejects.toThrow();
  });
});

describe("Awin", () => {
  it("lee las tiendas y reconoce sus dominios", () => {
    const stores = parseProgrammes(programmes);
    expect(stores).toEqual([{ id: "1001", name: "Tienda Ejemplo", domains: ["tienda.example", "outlet.example"] }]);
    expect(storeOf(new URL("https://m.tienda.example/x"), stores)?.id).toBe("1001");
    expect(storeOf(new URL("https://otratienda.example/x"), stores)).toBeNull();
    expect(parseProgrammes({ error: "x" })).toEqual([]);
  });

  it("escribe el enlace con nuestro número y saca la dirección de uno ajeno", () => {
    const link = awinLink({ id: "1001" }, "55", "https://tienda.example/a?b=1&c=2");
    expect(link).toBe("https://www.awin1.com/cread.php?awinmid=1001&awinaffid=55&ued=https%3A%2F%2Ftienda.example%2Fa%3Fb%3D1%26c%3D2");
    expect(awinDestination(link)).toBe("https://tienda.example/a?b=1&c=2");
    expect(awinDestination("https://awin1.com.malo.example/cread.php?ued=https://tienda.example/")).toBeNull();
  });
});

describe("enlaces de otras tiendas", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [k, v] of Object.entries({ ALIEXPRESS_APP_KEY: "123", ALIEXPRESS_APP_SECRET: "secreto", ALIEXPRESS_TRACKING_ID: "chollista", AWIN_API_TOKEN: "clave", AWIN_PUBLISHER_ID: "55" })) vi.stubEnv(k, v);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("averigua el producto de AliExpress, también con el enlace corto de otra persona", async () => {
    const item = "https://es.aliexpress.com/item/1005006123456789.html";
    const wanted = { ok: true, offer: { store: "AliExpress", url: item, affiliateUrl: promotion, ref: "1005006123456789" } };
    const request = net({ "https://s.click.aliexpress.com/e/_ajeno": `${item}?aff_fcid=ajeno`, "https://a.aliexpress.com/_x": `https://star.aliexpress.com/share/share.htm?redirectUrl=${encodeURIComponent(item)}` });
    for (const link of [item, "https://www.aliexpress.com/item/1005006123456789.html?spm=a2g", "https://s.click.aliexpress.com/e/_ajeno", "https://a.aliexpress.com/_x"]) expect(await readOffer(link, request), link).toMatchObject(wanted);
    expect(await readOffer("https://es.aliexpress.com/category/1/x.html", request)).toEqual({ ok: false, problem: "storeNotProduct" });
    expect(await readOffer("https://es.aliexpress.com/item/1005000000000000.html", request)).toEqual({ ok: false, problem: "storeNoAffiliate" });
  });

  it("cambia el afiliado de un enlace de Awin por el nuestro y limpia la dirección", async () => {
    const theirs = `https://www.awin1.com/cread.php?awinmid=1001&awinaffid=999&ued=${encodeURIComponent("https://www.tienda.example/zapatillas-running-hombre-123456.html?utm_source=x&color=2#fotos")}`;
    const request = net({ "https://tidd.ly/abc": theirs });
    for (const link of ["https://tidd.ly/abc", theirs, "https://www.tienda.example/zapatillas-running-hombre-123456.html?color=2"]) {
      const read = await readOffer(link, request);
      expect(read, link).toMatchObject({ ok: true, offer: { store: "Tienda Ejemplo", url: "https://www.tienda.example/zapatillas-running-hombre-123456.html?color=2", title: "zapatillas running hombre" } });
      const url = new URL((read as { offer: Offer }).offer.affiliateUrl);
      expect(url.searchParams.get("awinaffid")).toBe("55");
    }
  });

  it("calla con lo que no es de una tienda nuestra y no abre servidores desconocidos", async () => {
    const request = net({ "https://tidd.ly/otra": "https://www.awin1.com/cread.php?awinmid=7&awinaffid=9&ued=https%3A%2F%2Fnosomos.example%2Fp%2F1" });
    expect(await readOffer("https://noticias.example/2026/12/algo-pasa-12345.html", request)).toBeNull();
    expect(await readOffer("https://www.tienda.example/", request)).toBeNull();
    expect(await readOffer("https://tidd.ly/otra", request)).toEqual({ ok: false, problem: "storeUnknown" });
    expect(await readOffer("https://tidd.ly/caido", request)).toEqual({ ok: false, problem: "storeNoAnswer" });
  });

  it("sin claves no hace nada", async () => {
    vi.unstubAllEnvs();
    for (const k of ["ALIEXPRESS_APP_KEY", "AWIN_API_TOKEN"]) vi.stubEnv(k, "");
    const request = net({});
    for (const link of ["https://es.aliexpress.com/item/1005006123456789.html", "https://tidd.ly/abc", "https://www.tienda.example/a-b-12345.html"]) expect(await readOffer(link, request), link).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it("saca el nombre de la dirección", () => {
    expect(titleInPath(new URL("https://x.example/hombre/zapatos/bota-de-piel-marron-AB123456-01.html"))).toBe("bota de piel marron 01");
    expect(titleInPath(new URL("https://x.example/p/123456"))).toBeNull();
  });
});

describe("grupo con productos de otras tiendas", () => {
  const offer = (n: number, title: string | null): Offer => ({ store: "AliExpress", url: `https://es.aliexpress.com/item/${n}.html`, affiliateUrl: promotion, ref: String(n), title });
  async function run(links: string[], results: Record<string, OfferResult | null>, extra: Partial<GroupMessage> = {}) {
    const m: GroupMessage = { kind: "group", updateId: 1, chatId: -5, messageId: 7, text: "", links, linkTexts: links.map(() => ""), replyToBot: null, command: null, sender: null, edited: false, ...extra };
    const publishOffer = vi.fn<NonNullable<GroupDeps["offers"]>["publish"]>(async (_, p) => ({ outcome: "published", slug: p.slug, name: p.name }));
    const publish = vi.fn<GroupDeps["publish"]>(async (_, p) => ({ outcome: "published", slug: p.slug, name: p.name }));
    const reply = vi.fn<GroupDeps["reply"]>(async () => {});
    await handleGroupMessage(m, { active: async () => true, publish, reply, onPublished: vi.fn(), onUnknown: async () => {}, offers: { read: async (l) => results[l] ?? null, publish: publishOffer } });
    return { publish, publishOffer, reply, text: reply.mock.calls[0]?.[1] ?? null };
  }

  it("publica con el principio del título y contesta con la ficha", async () => {
    const r = await run(["a"], { a: { ok: true, offer: offer(100, "Lámpara de escritorio LED plegable, 3 colores, táctil, envío gratis") } });
    expect(r.publishOffer).toHaveBeenCalledWith(expect.anything(), { store: "AliExpress", url: "https://es.aliexpress.com/item/100.html", affiliateUrl: promotion, name: "Lámpara de escritorio LED plegable", slug: "lampara-de-escritorio-led-plegable-100", categoryId: expect.any(String) });
    expect(r.text).toContain("Añadido a Chollista: Lámpara de escritorio LED plegable");
    expect(r.text).not.toContain("aliexpress.com");
  });

  it("aplica los filtros y explica lo que no puede añadir", async () => {
    expect((await run(["a"], { a: { ok: true, offer: offer(1, "Vaper desechable, sabor menta") } })).text).toMatch(/no lo publicamos/);
    expect((await run(["a"], { a: { ok: true, offer: offer(1, null) } })).text).toMatch(/no dice qué producto es/);
    expect((await run(["a"], { a: { ok: false, problem: "storeNoAffiliate" } })).text).toMatch(/programa de afiliados/);
    // Con el nombre en el mensaje sí se puede.
    expect((await run(["a"], { a: { ok: true, offer: offer(1, null) } }, { text: "Mochila de senderismo 40 litros" })).publishOffer).toHaveBeenCalled();
  });

  it("no contesta a un enlace cualquiera", async () => {
    expect((await run(["https://noticias.example/x"], {})).reply).not.toHaveBeenCalled();
  });

  it("junta en una respuesta productos de Amazon y de otra tienda", async () => {
    const amazon = "https://www.amazon.es/Botella-Termica-Acero/dp/B07XLML2YS";
    const r = await run([amazon, "a"], { a: { ok: true, offer: offer(100, "Lámpara de escritorio LED") } });
    expect(r.publish).toHaveBeenCalledTimes(1);
    expect(r.publishOffer).toHaveBeenCalledTimes(1);
    expect(r.reply).toHaveBeenCalledTimes(1);
    expect(r.text).toMatch(/Añadidos a Chollista[\s\S]*Botella Termica Acero[\s\S]*Lámpara de escritorio LED/);
    expect(new Set([r.publish.mock.calls[0][0].updateId, r.publishOffer.mock.calls[0][0].updateId]).size).toBe(2);
  });
});

it("el botón lleva a la tienda, salvo que el enlace esté por comprobar", () => {
  const offer = { store: "AliExpress", url: promotion };
  expect(publicProductUrl({ asin: null, offer, linkStatus: "resolved" })).toBe(promotion);
  expect(publicProductUrl({ asin: null, offer, linkStatus: "pending_review" })).toBeNull();
});

describe("comprobación de las claves en Configuración", () => {
  const queryBody = (product: unknown[]) => ({ aliexpress_affiliate_product_query_response: { resp_result: { resp_code: 200, result: { products: { product } } } } });
  const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
  beforeEach(() => {
    vi.stubEnv("ALIEXPRESS_APP_KEY", "clave-app");
    vi.stubEnv("ALIEXPRESS_APP_SECRET", "secreto-app");
    vi.stubEnv("ALIEXPRESS_TRACKING_ID", "chollista");
    vi.stubEnv("AWIN_API_TOKEN", "ficha-awin");
    vi.stubEnv("AWIN_PUBLISHER_ID", "4321");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sin claves dice cuáles faltan y no pregunta a nadie", async () => {
    vi.stubEnv("ALIEXPRESS_APP_SECRET", "");
    vi.stubEnv("AWIN_PUBLISHER_ID", "");
    const request = answer({});
    expect(await aliexpressStatus(request)).toEqual({ state: "off", detail: "Falta en Vercel: ALIEXPRESS_APP_SECRET" });
    expect(await awinStatus(request)).toEqual({ state: "off", detail: "Falta en Vercel: AWIN_PUBLISHER_ID" });
    expect(request).not.toHaveBeenCalled();
  });

  it("da por buenas las que devuelven un enlace nuestro o alguna tienda", async () => {
    expect((await aliexpressStatus(answer(queryBody([{ promotion_link: promotion }])))).state).toBe("ok");
    expect(await awinStatus(answer(programmes))).toEqual({ state: "ok", detail: "1 tienda aceptada: Tienda Ejemplo." });
  });

  it("orienta sobre la clave que falla, sin enseñar ninguna", async () => {
    const signature = await aliexpressStatus(answer({ error_response: { code: "IncompleteSignature", msg: "clave-app secreto-app" } }));
    expect(signature).toMatchObject({ state: "error", detail: expect.stringMatching(/IncompleteSignature.*ALIEXPRESS_APP_SECRET/) });
    expect(signature.detail).not.toMatch(/clave-app|secreto-app/);
    expect((await aliexpressStatus(answer(queryBody([{ promotion_link: "" }])))).detail).toContain("ALIEXPRESS_TRACKING_ID");
    expect((await awinStatus(answer({}, 401))).detail).toContain("AWIN_API_TOKEN");
    expect((await awinStatus(answer({}, 403))).detail).toContain("AWIN_PUBLISHER_ID");
    expect((await awinStatus(answer([]))).detail).toContain("ninguna tienda");
    vi.stubEnv("AWIN_PUBLISHER_ID", "abc");
    expect((await awinStatus(answer({}))).state).toBe("error");
  });
});

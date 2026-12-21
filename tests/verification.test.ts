import { afterEach, describe, expect, it, vi } from "vitest";
import { deals } from "@/data/deals";
import { productById } from "@/data/products";
import { amazonCredentials, fetchAmazonItems, parseItem } from "@/lib/amazon-api";
import { getDeals } from "@/lib/repository";
import { applyAmazonLink, applyAmazonPrice, hideUnverifiedPrice, priceStatus, titleMatches, type AmazonItem } from "@/lib/verification";

const NOW = Date.parse("2026-12-21T20:00:00Z");
const at = "2026-12-21T19:00:00Z";
const deal = deals[0];
const item = (over: Partial<AmazonItem> = {}): AmazonItem => ({ title: "TP-Link Tapo C200", price: 20, previousPrice: 40, available: true, checkedAt: at, ...over });
const eur = (amount: number) => ({ money: { amount, currency: "EUR" } });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("estado del precio", () => {
  it("distingue sin verificar, verificado y pendiente de actualizar", () => {
    expect(priceStatus({ verifiedAt: null }, NOW)).toBe("unverified");
    expect(priceStatus({ verifiedAt: at }, NOW)).toBe("verified");
    expect(priceStatus({ verifiedAt: "2026-12-20T19:59:00Z" }, NOW)).toBe("stale");
    expect(priceStatus({ verifiedAt: at }, null)).toBe("stale");
  });
});

describe("aplicar la respuesta de Amazon", () => {
  it("usa su precio y calcula el descuento sin alterar el original", () => {
    expect(applyAmazonPrice(deal, item()).pricing).toMatchObject({ price: 20, previousPrice: 40, discountPercent: 50, verifiedAt: at, source: "amazon_api" });
    expect(deal.pricing.verifiedAt).toBeNull();
  });
  it("sin rebaja en Amazon no muestra descuento", () => {
    expect(applyAmazonPrice(deal, item({ previousPrice: null })).pricing).toMatchObject({ previousPrice: null, discountPercent: null });
    expect(applyAmazonPrice(deal, item({ previousPrice: 15 })).pricing).toMatchObject({ previousPrice: null, discountPercent: null });
  });
  it("retira el chollo no disponible y conserva el original si falta el precio", () => {
    expect(applyAmazonPrice(deal, item({ available: false })).status).toBe("unavailable");
    expect(applyAmazonPrice(deal, item({ price: null }))).toBe(deal);
    expect(applyAmazonPrice(deal, undefined)).toBe(deal);
  });
  it("comprueba el enlace por la marca", () => {
    expect(titleMatches({ brand: "L'Oréal Paris" }, "L’Oreal Paris Revitalift")).toBe(true);
    expect(titleMatches({ brand: "Braun" }, "Philips OneBlade")).toBe(false);
    expect(titleMatches({ brand: null }, "Algo")).toBeNull();
    expect(applyAmazonLink(productById["p-tapo-c200"], item()).linkStatus).toBe("verified");
    expect(applyAmazonLink(productById["p-tapo-c200"], item({ title: "Otra cosa" })).linkStatus).toBe("resolved");
  });
});

describe("leer la respuesta de la API", () => {
  it("elige la oferta destacada", () => {
    const r = parseItem({ offersV2: { listings: [{ price: eur(50) }, { isBuyBoxWinner: true, availability: { type: "IN_STOCK" }, condition: { value: "New" }, price: { ...eur(20), savingBasis: eur(40) } }] } }, at);
    expect(r).toMatchObject({ price: 20, previousPrice: 40, available: true });
  });
  it("descarta otra moneda, usados y agotados", () => {
    expect(parseItem({ offersV2: { listings: [{ price: { money: { amount: 9, currency: "USD" } } }] } }, at).price).toBeNull();
    expect(parseItem({ offersV2: { listings: [{ condition: { value: "Used" }, price: eur(9) }] } }, at).price).toBeNull();
    expect(parseItem({ offersV2: { listings: [{ availability: { type: "OUT_OF_STOCK" }, price: eur(9) }] } }, at)).toMatchObject({ price: null, available: false });
    expect(parseItem({}, at)).toMatchObject({ price: null, available: true });
  });
});

describe("consulta a Amazon", () => {
  const cred = { id: "id", secret: "secreto", tag: "prueba-21" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it("pide el token, agrupa de 10 en 10 y reintenta si hay límite", async () => {
    vi.useFakeTimers();
    let limited = false;
    const calls: { itemIds: string[]; partnerTag: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("/auth/")) return json({ access_token: "t" });
      if (!limited) {
        limited = true;
        return json({}, 429);
      }
      expect(init.headers).toMatchObject({ Authorization: "Bearer t", "x-marketplace": "www.amazon.es" });
      const body = JSON.parse(init.body as string);
      calls.push(body);
      return json({ itemsResult: { items: body.itemIds.map((asin: string) => ({ asin, offersV2: { listings: [{ price: eur(5) }] } })) } });
    });
    const asins = Array.from({ length: 12 }, (_, i) => `B${String(i).padStart(9, "0")}`);
    const p = fetchAmazonItems(asins, cred);
    await vi.runAllTimersAsync();
    const r = await p;
    expect(calls.map((c) => c.itemIds.length)).toEqual([10, 2]);
    expect(calls[0].partnerTag).toBe("prueba-21");
    expect(Object.keys(r)).toHaveLength(12);
  });

  it("falla sin mostrar el secreto si las credenciales no valen", async () => {
    vi.stubGlobal("fetch", async () => json({ error: "secreto" }, 401));
    await expect(fetchAmazonItems(["B07XLML2YS"], cred)).rejects.toThrow(/^Amazon respondió 401 en \/auth\/o2\/token$/);
  });

  it("con etiqueta de afiliado no muestra precios sin verificar ni datos internos", async () => {
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "prueba-21");
    const shown = await getDeals();
    expect(shown).toHaveLength(3);
    for (const d of shown) expect(d.pricing).toMatchObject({ price: null, previousPrice: null, discountPercent: null });
    expect(JSON.stringify(shown)).not.toMatch(/sourceReference|"rating"|"source":\{|"verification"|"createdAt"|"reviewNotes"/);
    expect(deals[0].pricing.price).toBe(24.95);
    const verified = applyAmazonPrice(deal, item());
    expect(hideUnverifiedPrice(verified)).toBe(verified);
  });

  it("sin credenciales no hace peticiones y deja los precios sin verificar", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    vi.stubEnv("AMAZON_CREATORS_CREDENTIAL_ID", "");
    expect(amazonCredentials()).toBeNull();
    expect((await getDeals()).every((d) => d.pricing.verifiedAt === null)).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
});

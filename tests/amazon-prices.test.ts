import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AmazonItem } from "@/lib/verification";

const HOUR = 3_600_000;
const START = Date.parse("2026-12-25T20:00:00Z");
const cred = { id: "id", secret: "secreto", tag: "prueba-21" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const product = (n: number) => ({ id: `p-${n}`, asin: `B${String(n).padStart(9, "0")}`, brand: null });
const list = (length: number) => Array.from({ length }, (_, i) => product(i));
const item = (checkedAt: number): AmazonItem => ({ title: null, price: 5, previousPrice: null, available: true, checkedAt: new Date(checkedAt).toISOString() });

const store = new Map<string, unknown>();
const ttls: number[] = [];
const background: Promise<unknown>[] = [];
const life = vi.fn();
vi.mock("next/cache", () => ({ cacheLife: (l: unknown) => life(l), cacheTag: () => {} }));
vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: async (k: string) => structuredClone(store.get(k)),
    set: async (k: string, v: unknown, o: { ttl: number }) => (ttls.push(o.ttl), void store.set(k, structuredClone(v))),
    delete: async (k: string) => void store.delete(k),
  }),
  waitUntil: (p: Promise<unknown>) => void background.push(p),
}));

let requests: { at: number; itemIds: string[]; partnerTag: string }[];
let tokens: number;
let answer: (asins: string[], n: number) => Response;
const items = (asins: string[]) => json({ itemsResult: { items: asins.map((asin) => ({ asin, offersV2: { listings: [{ price: { money: { amount: 5, currency: "EUR" } } }] } })) } });

let lib: typeof import("@/lib/amazon-prices");
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers({ now: START });
  store.clear();
  ttls.length = background.length = 0;
  life.mockClear();
  requests = [];
  tokens = 0;
  answer = items;
  vi.stubEnv("AMAZON_CREATORS_CREDENTIAL_ID", cred.id);
  vi.stubEnv("AMAZON_CREATORS_CREDENTIAL_SECRET", cred.secret);
  vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", cred.tag);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    if (url.includes("/auth/")) return tokens++, json({ access_token: "t", expires_in: 3600 });
    expect(init.headers).toMatchObject({ Authorization: "Bearer t", "x-marketplace": "www.amazon.es" });
    requests.push({ at: Date.now(), ...body });
    return answer(body.itemIds, requests.length);
  });
  lib = await import("@/lib/amazon-prices");
});
afterEach(async () => {
  await vi.runAllTimersAsync(); // lo que quede por detrás, antes de devolver el fetch de verdad
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const read = (products: ReturnType<typeof list>) => lib.getAmazonItems(products as never);
const round = async (products: ReturnType<typeof list>) => {
  const before = await read(products);
  await vi.runAllTimersAsync();
  await Promise.all(background);
  return Object.keys(before).length;
};

describe("precios de Amazon por tandas", () => {
  it("la página no espera a Amazon: responde con lo que haya y pregunta por detrás", async () => {
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    expect(await read(list(3))).toEqual({});
    expect(background).toHaveLength(1);
    expect(life).toHaveBeenLastCalledWith({ stale: 300, revalidate: 60, expire: 12 * 3600 });
  });

  it("con cientos de productos reparte las peticiones y no repite ninguno", async () => {
    const products = list(250);
    expect(await round(products)).toBe(0);
    expect(requests).toHaveLength(8);
    vi.advanceTimersByTime(60_000);
    expect(await round(products)).toBe(80);
    await round(products);
    await round(products);
    expect(Object.keys(await read(products))).toHaveLength(250);
    expect(life).toHaveBeenLastCalledWith(expect.objectContaining({ revalidate: 3600 }));
    const asked = requests.flatMap((r) => r.itemIds);
    expect(asked).toHaveLength(250);
    expect(new Set(asked).size).toBe(250);
    expect(Math.max(...requests.map((r) => r.itemIds.length))).toBe(10);
    expect(tokens).toBe(1);
    expect(requests[0].partnerTag).toBe("prueba-21");
  });

  it("no pasa de una petición por segundo", async () => {
    await round(list(80));
    const gaps = requests.slice(1).map((r, i) => r.at - requests[i].at);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1000);
  });

  it("dos páginas a la vez no preguntan dos veces", async () => {
    await Promise.all([read(list(30)), read(list(30))]);
    await vi.runAllTimersAsync();
    expect(requests).toHaveLength(3);
  });

  it("al añadir un producto pregunta solo por él y conserva los demás", async () => {
    await round(list(20));
    requests = [];
    const products = list(21);
    expect(await round(products)).toBe(20);
    expect(requests.map((r) => r.itemIds)).toEqual([[products[20].asin]]);
  });

  it("primero los que faltan y después los más antiguos", () => {
    const [a, b, c, d] = list(4);
    const saved = { [a.asin]: item(START - 2 * HOUR), [b.asin]: item(START - 3 * HOUR), [c.asin]: item(START - 1000) };
    expect(lib.pendingAsins([a, b, c, d, d], saved, START)).toEqual([d.asin, b.asin, a.asin]);
  });

  it("a la hora renueva los precios y mientras tanto enseña los anteriores", async () => {
    await round(list(5));
    vi.setSystemTime(Date.now() + HOUR);
    expect(await round(list(5))).toBe(5);
    expect(requests).toHaveLength(2);
  });

  it("deja de usar un precio a las 12 horas: con la página guardada, nunca pasa de 24", async () => {
    await round(list(5));
    vi.setSystemTime(Date.now() + 12 * HOUR);
    expect(await read(list(5))).toEqual({});
    expect(Math.max(...ttls)).toBeLessThanOrEqual(12 * 3600);
  });

  it("si Amazon falla a medias guarda lo conseguido y espera 10 minutos", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    answer = (asins, n) => (n === 2 ? json({ message: "secreto" }, 429) : items(asins));
    await round(list(30));
    expect(requests).toHaveLength(2);
    expect(error).toHaveBeenCalledExactlyOnceWith("[amazon] No se han podido consultar los precios: Amazon respondió 429 en /catalog/v1/getItems");
    expect(Object.keys(await read(list(30)))).toHaveLength(10);
    expect(life).toHaveBeenLastCalledWith(expect.objectContaining({ revalidate: 600 }));
    expect(requests).toHaveLength(2);
    vi.setSystemTime(Date.now() + 10 * 60_000);
    await round(list(30));
    expect(Object.keys(await read(list(30)))).toHaveLength(30);
  });

  it("un producto que Amazon no reconoce no se pide sin parar ni para a los demás", async () => {
    answer = () => json({ type: "ResourceNotFoundException" }, 404);
    await round(list(3));
    expect(await read(list(3))).toMatchObject({ [product(0).asin]: { price: null, available: true } });
    await round(list(3));
    expect(requests).toHaveLength(1);
  });

  it("otro 404 es un fallo, no un producto desconocido", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answer = () => json({}, 404);
    await round(list(3));
    expect(await read(list(3))).toEqual({});
  });

  it("con las credenciales rechazadas avisa sin escribir el secreto y pide otro token después", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    answer = () => json({ type: "UnauthorizedException", message: "secreto" }, 401);
    await round(list(3));
    expect(JSON.stringify(error.mock.calls)).not.toContain("secreto");
    vi.setSystemTime(Date.now() + 10 * 60_000);
    answer = items;
    await round(list(3));
    expect(tokens).toBe(2);
    expect(Object.keys(await read(list(3)))).toHaveLength(3);
  });

  it("no pregunta al compilar ni sin credenciales", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await round(list(3));
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("AMAZON_CREATORS_CREDENTIAL_ID", "");
    expect(await read(list(3))).toEqual({});
    expect(background).toHaveLength(0);
    expect(requests).toHaveLength(0);
  });
});

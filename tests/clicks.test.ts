import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/pulsaciones/route";
import { clickPage, clicksByDay, pageLabel, totals } from "@/lib/clicks";

const { query, connect } = vi.hoisted(() => {
  const query = vi.fn(async (...call: unknown[]) => call);
  return { query, connect: vi.fn((...call: unknown[]) => (void call, query)) };
});
vi.mock("server-only", () => ({}));
vi.mock("postgres", () => ({ default: connect }));
vi.mock("next/server", () => ({ after: (work: () => Promise<void>) => work() }));

// Vercel también ejecuta estas pruebas, y allí las copias de prueba no cuentan.
beforeEach(() => vi.stubEnv("VERCEL_ENV", "production"));
afterEach(() => vi.unstubAllEnvs());

describe("recuento de pulsaciones", () => {
  it("anota la página de la web y nada de lo que alguien pueda escribir en la dirección", () => {
    expect(clickPage("/", "tapo-c200")).toBe("/");
    expect(clickPage("/producto/tapo-c200", "tapo-c200")).toBe("/producto");
    expect(clickPage("/producto/otro-producto", "tapo-c200")).toBe("/producto/otros");
    expect(clickPage("/categoria/hogar", "tapo-c200")).toBe("/categoria/hogar");
    expect(clickPage("/guias/irrigador-dental", "tapo-c200")).toBe("/guias/irrigador-dental");
    expect(clickPage("/ideas-para-reyes", "tapo-c200")).toBe("/ideas-para-reyes");
    expect(clickPage("/herramientas/consumo-electrico", "tapo-c200")).toBe("/herramientas/consumo-electrico");
    expect(clickPage("/herramientas/amigo-invisible/papelito", "tapo-c200")).toBe("/herramientas/amigo-invisible/papelito");
    for (const path of ["", "/herramientas/otra", "/guias", "/guias/mi-nombre", "/categoria/constructor", "/categoria/hogar/mas", "/chollos?q=algo", "/toString", "/admin"]) expect(clickPage(path, "tapo-c200"), path).toBeNull();
    expect(pageLabel("/categoria/hogar")).toBe("Hogar");
  });

  it("suma de más a menos", () => {
    const rows = [{ page: "/", clicks: 1, product_id: "a" }, { page: "/chollos", clicks: 3, product_id: "b" }, { page: "/", clicks: 1, product_id: "b" }];
    expect(totals(rows, (r) => r.product_id)).toEqual([{ key: "b", clicks: 4 }, { key: "a", clicks: 1 }]);
    expect(totals(rows, (r) => r.page)).toEqual([{ key: "/chollos", clicks: 3 }, { key: "/", clicks: 2 }]);
  });

  it("cuenta por días, con los vacíos de en medio y sin los de antes de empezar", () => {
    const row = (day: string, product_id: string, clicks: number) => ({ day, product_id, clicks, page: "/" });
    expect(clicksByDay([row("2026-12-30", "a", 1), row("2026-12-30", "b", 2), row("2027-01-01", "a", 4)], "2027-01-02")).toEqual([
      { day: "2027-01-02", clicks: 0, top: null },
      { day: "2027-01-01", clicks: 4, top: "a" },
      { day: "2026-12-31", clicks: 0, top: null },
      { day: "2026-12-30", clicks: 3, top: "b" },
    ]);
    expect(clicksByDay([], "2027-01-02")).toEqual([]);
  });

  it("solo guarda producto y página, y solo lo que llega de la propia web", async () => {
    const send = async (body: unknown, site = "same-origin") => {
      query.mockClear();
      const headers = { "sec-fetch-site": site, "x-forwarded-for": "203.0.113.7", "user-agent": "Navegador", cookie: "a=b" };
      const response = await POST(new Request("https://chollista.test/api/pulsaciones", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }));
      expect(response.status).toBe(204);
      return query.mock.calls.map(([, ...values]) => values);
    };
    const good = { slug: "tapo-c200", page: "/chollos" };
    vi.stubEnv("AUTOMATION_DATABASE_URL", "");
    expect(await send(good)).toEqual([]);
    vi.stubEnv("AUTOMATION_DATABASE_URL", "postgres://x:y@localhost:5432/z");
    expect(await send(good)).toEqual([["tapo-c200", "/chollos"]]);
    expect(await send({ ...good, page: "/producto/otro-producto" })).toEqual([["tapo-c200", "/producto/otros"]]);
    expect(await send(good, "cross-site")).toEqual([]);
    for (const bad of ["{", "null", {}, { slug: "tapo-c200", page: "/otra" }, { slug: 5, page: "/" }]) expect(await send(bad)).toEqual([]);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(await send(good)).toEqual([]);
  });

  it("un fallo de la base de datos no llega a quien pulsa", async () => {
    vi.stubEnv("AUTOMATION_DATABASE_URL", "postgres://x:y@localhost:5432/z");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    query.mockRejectedValueOnce(Object.assign(new Error("postgres://secreto"), { code: "42883" }));
    const response = await POST(new Request("https://chollista.test/api/pulsaciones", { method: "POST", headers: { "sec-fetch-site": "same-origin" }, body: JSON.stringify({ slug: "a", page: "/" }) }));
    expect(response.status).toBe(204);
    expect(log.mock.calls.flat().join()).toBe("[pulsaciones] No se ha podido sumar: 42883");
    log.mockRestore();
  });
});

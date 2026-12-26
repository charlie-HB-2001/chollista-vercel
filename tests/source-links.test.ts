import { describe, expect, it } from "vitest";
import { guides } from "@/data/guides";
import { checkLink, citedSources } from "@/lib/source-links";

const answer = (status: number, url = "") => (async () => Object.defineProperty(new Response(null, { status }), "url", { value: url })) as unknown as typeof fetch;
/** La página responde `status` y la portada, `home`. */
const missing = (status: number, home: number) => (async (address: string) => new Response(null, { status: new URL(address).pathname === "/" ? home : status })) as unknown as typeof fetch;
const failure = (error: Error) => (async () => Promise.reject(error)) as unknown as typeof fetch;
const page = "https://ejemplo.es/consejos/pilas";

describe("fuentes citadas", () => {
  it("cada dirección sale una vez y dice en qué guías y con qué título se cita", () => {
    const sources = citedSources();
    expect(new Set(sources.map((s) => s.url)).size).toBe(sources.length);
    for (const g of guides) for (const s of g.sources) expect(sources.find((c) => c.url === s.url)!.citedIn).toContainEqual(`Guía /guias/${g.slug}: «${s.title}» (${s.publisher})`);
  });

  it("no se visita Amazon", () => {
    for (const { url } of citedSources()) expect(new URL(url).hostname).not.toMatch(/(^|\.)(amazon|amzn)\./);
  });
});

describe("si una fuente sigue existiendo", () => {
  it("ha desaparecido si la web lo dice, si lleva a la portada o si no hay dominio", async () => {
    expect(await checkLink(page, missing(404, 200))).toEqual({ state: "gone", reason: "responde 404" });
    expect((await checkLink(page, missing(410, 200))).state).toBe("gone");
    expect((await checkLink(page, answer(200, "https://ejemplo.es/es/"))).state).toBe("gone");
    expect((await checkLink(page, failure(new TypeError("fetch failed", { cause: { code: "ENOTFOUND" } })))).state).toBe("gone");
  });

  it("un rechazo, un corte o una espera larga no son una desaparición", async () => {
    for (const status of [403, 429, 500, 503]) expect((await checkLink(page, answer(status))).state).toBe("unknown");
    expect((await checkLink(page, failure(new TypeError("fetch failed", { cause: { code: "ECONNRESET" } })))).state).toBe("unknown");
    expect((await checkLink(page, failure(new DOMException("", "TimeoutError")))).state).toBe("unknown");
  });

  it("si la web contesta «no existe» también en su portada, no se sabe", async () => {
    expect((await checkLink(page, missing(404, 404))).state).toBe("unknown");
    expect((await checkLink(page, missing(404, 403))).state).toBe("unknown");
  });

  it("abre, también si la web la ha cambiado de sitio", async () => {
    expect(await checkLink(page, answer(200, "https://www.ejemplo.es/salud/pilas"))).toEqual({ state: "ok" });
  });
});

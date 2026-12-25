import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { INDEXNOW_KEY, notifySearchEngines, urlsToNotify } from "@/lib/indexnow";

const WEB = "https://chollista.example";
const entry = (path: string, date?: string) => `<url>\n<loc>${WEB}${path}</loc>\n${date ? `<lastmod>${date}</lastmod>\n` : ""}</url>`;
const sitemap = `<urlset>${entry("/guias/a", "2026-12-26")}${entry("/chollos", "2026-12-25T10:00:00.000Z")}${entry("/guias/b", "2026-12-20")}${entry("/favoritos")}</urlset>`;

function web({ key = INDEXNOW_KEY, map = sitemap, status = 200 } = {}) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === "POST") return new Response(null, { status });
    return new Response(String(url).endsWith("/sitemap.xml") ? map : key);
  });
}

describe("aviso a los buscadores", () => {
  it("la clave está publicada en su archivo y tiene un formato válido", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-zA-Z0-9-]{8,128}$/);
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, "utf8")).toBe(INDEXNOW_KEY);
  });

  it("elige las páginas con fecha reciente, o todas", () => {
    expect(urlsToNotify(sitemap, "2026-12-25")).toEqual([`${WEB}/guias/a`, `${WEB}/chollos`]);
    expect(urlsToNotify(sitemap)).toHaveLength(4);
  });

  it("manda solo esas páginas, con la clave", async () => {
    const request = web({ status: 202 });
    expect(await notifySearchEngines(WEB, "2026-12-25", request)).toBe(2);
    const [url, init] = request.mock.calls.at(-1)!;
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(JSON.parse(init!.body as string)).toEqual({ host: "chollista.example", key: INDEXNOW_KEY, urlList: [`${WEB}/guias/a`, `${WEB}/chollos`] });
  });

  it("no avisa si no hay nada nuevo ni de páginas de otra dirección", async () => {
    for (const [request, since] of [[web(), "2027-01-01"], [web({ map: sitemap.replaceAll(WEB, "https://otra.example") }), undefined]] as const) {
      expect(await notifySearchEngines(WEB, since, request)).toBe(0);
      expect(request).toHaveBeenCalledOnce();
    }
  });

  it("dice qué falla: la clave de la web o el buscador", async () => {
    const other = web({ key: "otra-clave" });
    await expect(notifySearchEngines(WEB, undefined, other)).rejects.toThrow("clave");
    expect(other.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    await expect(notifySearchEngines(WEB, undefined, web({ status: 429 }))).rejects.toThrow("429");
  });
});

import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { dealsFeed } from "@/lib/feed";
import { getDeals } from "@/lib/repository";

const count = (xml: string, text: string) => xml.split(text).length - 1;

describe("RSS de chollos", () => {
  it("tiene un elemento por chollo, enlaza a la web y no lleva enlaces ni precios de Amazon", async () => {
    const deals = await getDeals();
    const xml = dealsFeed(deals);
    expect(count(xml, "<item>")).toBe(deals.length);
    expect(xml).toContain(`/producto/${deals[0].product.slug}</link>`);
    expect(xml).not.toMatch(/amazon\.es|€/);
  });

  it("escapa los signos especiales y quita los caracteres que XML no admite", async () => {
    const [deal] = await getDeals();
    const xml = dealsFeed([{ ...deal, headline: 'Taza <b>"1 & 2"</b>\u0007', validUntil: "2026-12-26T22:59:00Z" }]);
    expect(xml).toContain("<title>Taza &lt;b&gt;&quot;1 &amp; 2&quot;&lt;/b&gt;</title>");
    expect(xml).toContain("Hasta el 26 dic 2026, 23:59.");
  });

  it("sin chollos sigue siendo un canal válido", () => {
    expect(dealsFeed([])).toMatch(/<channel>[\s\S]*<title>Chollos de Chollista<\/title>[\s\S]*<\/channel>/);
  });
});

describe("sitemap", () => {
  it("fecha la portada y Chollos con el último publicado", async () => {
    const [latest] = await getDeals();
    const chollos = (await sitemap()).find((p) => p.url.endsWith("/chollos"))!;
    expect(chollos.lastModified).toBe(latest.publishedAt);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdBox, AdSlot } from "@/components/ad-slot";
import { ads, pickAd, type PaidAd } from "@/data/ads";
import { guideBySlug } from "@/data/guides";

vi.mock("@/lib/repository", () => ({ cachedNow: async () => Date.parse("2027-02-10T12:00:00Z") }));
afterEach(() => vi.unstubAllEnvs());

const at = (iso: string) => Date.parse(iso);
const paid: PaidAd = { kind: "paid", id: "prueba", advertiser: "Empresa de prueba", title: "Título", text: "Texto", cta: "Ver", href: "https://empresa.example", from: "2027-02-01", until: "2027-02-28" };

describe("hueco de anuncios", () => {
  it("enseña lo que está en fecha, hora de Madrid", () => {
    const inGuide = (iso: string) => pickAd(at(iso), "/guias/irrigador-dental")?.id;
    expect([inGuide("2027-01-06T12:00:00Z"), inGuide("2027-01-07T12:00:00Z")]).toEqual(["reyes", "descuento-real"]);
    const id = (iso: string) => pickAd(at(iso), "/", [paid])?.id ?? null;
    expect([id("2027-01-31T22:59:00Z"), id("2027-01-31T23:00:00Z"), id("2027-02-28T22:59:00Z"), id("2027-02-28T23:00:00Z")]).toEqual([null, "prueba", "prueba", null]);
  });

  it("una página no se anuncia a sí misma, ni se repite Reyes donde ya está enlazado", () => {
    expect(pickAd(at("2026-12-27T12:00:00Z"), "/")?.id).toBe("descuento-real");
    expect(pickAd(at("2027-02-10T12:00:00Z"), "/guias/descuento-real")).toBeNull();
  });

  it("se apaga con ADS_ENABLED=no", async () => {
    expect(await AdSlot({ path: "/" })).not.toBeNull();
    vi.stubEnv("ADS_ENABLED", "no");
    expect(await AdSlot({ path: "/" })).toBeNull();
  });

  it("el de otra empresa dice que es publicidad y de quién, y su enlace va marcado como patrocinado", () => {
    const html = renderToStaticMarkup(<AdBox ad={paid} />);
    expect(html).toContain("Publicidad de Empresa de prueba");
    expect(html).toMatch(/rel="sponsored nofollow/);
    expect(renderToStaticMarkup(<AdBox ad={ads[0]} />)).toContain("De Chollista");
  });

  it("los anuncios guardados cumplen docs/PUBLICIDAD.md", () => {
    expect(new Set(ads.map((a) => a.id)).size).toBe(ads.length);
    for (const ad of ads) {
      expect(`${ad.title} ${ad.text} ${ad.cta}`, ad.id).not.toMatch(/amazon/i);
      if (ad.kind === "paid") {
        expect(ad.from <= ad.until, ad.id).toBe(true);
        expect(new URL(ad.href).hostname, ad.id).not.toMatch(/amazon|amzn|^a\.co$/);
      } else if (ad.href.startsWith("/guias/")) expect(guideBySlug(ad.href.slice(7)), ad.id).toBeDefined();
    }
  });
});

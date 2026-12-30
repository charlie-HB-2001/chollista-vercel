import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductAnswer } from "@/components/product-answer";
import { agoText, daysSince, daysText, elapsed } from "@/lib/deal-age";
import type { DealPricing } from "@/lib/types";

const renderedAt = Date.parse("2026-12-30T08:00:00+01:00");
const pricing: DealPricing = { currency: "EUR", price: null, previousPrice: null, discountPercent: null, source: "source_document", observedAt: "2026-12-14T08:00:00+01:00", verifiedAt: null };
const render = (p: DealPricing | null, deal: { publishedAt: string; validUntil: string | null } | null) => renderToStaticMarkup(<ProductAnswer pricing={p} deal={deal} renderedAt={renderedAt} />);

describe("antigüedad de un chollo", () => {
  it("cuenta días de calendario en Madrid", () => {
    expect(daysSince("2026-12-29T23:50:00+01:00", Date.parse("2026-12-30T00:10:00+01:00"))).toBe(1);
    expect(daysSince("2026-12-30T00:10:00+01:00", renderedAt)).toBe(0);
    expect([0, 1, 16].map(daysText)).toEqual(["Hoy", "1 día", "16 días"]);
    expect([0, 1, 16].map(agoText)).toEqual(["hoy", "ayer", "hace 16 días"]);
  });

  it("la barra no se sale de su sitio", () => {
    const [start, end] = ["2026-12-20T00:00:00Z", "2026-12-30T00:00:00Z"];
    expect(elapsed(start, end, Date.parse("2026-12-25T00:00:00Z"))).toBe(0.5);
    expect(elapsed(start, end, Date.parse("2027-01-05T00:00:00Z"))).toBe(1);
    expect(elapsed(end, start, renderedAt)).toBe(1);
  });
});

describe("dato principal de la ficha", () => {
  const publishedAt = "2026-12-14T07:59:00+01:00";

  it("sin precio dice los días y avisa de que no está comprobado, sin barra", () => {
    const html = render(pricing, { publishedAt, validUntil: null });
    expect(html).toContain("16 días");
    expect(html).toContain("No hemos comprobado");
    expect(html).not.toContain("width:");
  });

  it("sin precio y con fecha de fin dice cuánto queda", () => {
    const html = render(pricing, { publishedAt, validUntil: "2027-01-02T23:59:00+01:00" });
    expect(html).toContain("3 días");
    expect(html).toContain("para que termine la oferta");
    expect(render(pricing, { publishedAt, validUntil: "2026-12-30T23:59:00+01:00" })).toContain("Termina hoy a las 23:59");
    expect(render(pricing, { publishedAt, validUntil: "2026-12-30T07:00:00+01:00" })).toContain("Terminada");
  });

  it("con precio lo enseña, y con fecha de fin añade la barra", () => {
    const html = render({ ...pricing, price: 24.95, previousPrice: 39.99, discountPercent: 38 }, { publishedAt, validUntil: "2027-01-02T23:59:00+01:00" });
    expect(html).toContain("24,95");
    expect(html).toContain("Precio sin verificar");
    expect(html).toContain("width:");
    // El descuento solo vale si se ha comprobado en Amazon hace menos de 24 horas.
    expect(html).not.toContain("38 %");
  });

  it("un favorito sin precio comprobado no inventa ningún dato", () => {
    expect(render(null, null)).toBe("");
    expect(render({ ...pricing, price: 10 }, null)).toBe("");
  });
});

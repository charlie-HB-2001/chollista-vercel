import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isActive } from "@/components/nav-config";
import { PriceDisplay } from "@/components/price-display";
import type { DealPricing } from "@/lib/types";

const pricing: DealPricing = {
  currency: "EUR",
  price: 12,
  previousPrice: 20,
  discountPercent: 40,
  source: "source_document",
  observedAt: "2026-12-20T10:00:00Z",
  verifiedAt: null,
};

describe("PriceDisplay", () => {
  it("no muestra precio anterior ni descuento si no están verificados", () => {
    const html = renderToStaticMarkup(<PriceDisplay pricing={pricing} />);
    expect(html).not.toContain("Sin verificar");
    expect(html).toContain("Compruébalos en Amazon");
    expect(html).toContain("12,00");
    expect(html).not.toContain("20,00");
    expect(html).not.toContain("40 %");
  });

  it("tampoco los muestra si la comprobación puede estar caducada", () => {
    const html = renderToStaticMarkup(<PriceDisplay pricing={{ ...pricing, source: "amazon_api", verifiedAt: "2026-12-20T10:00:00Z" }} />);
    expect(html).toContain("Pendiente de actualizar");
    expect(html).not.toContain("40 %");
  });

  it("no ocupa sitio cuando no hay precio", () => {
    expect(renderToStaticMarkup(<PriceDisplay pricing={{ ...pricing, price: null }} />)).toBe("");
  });
});

describe("menú", () => {
  it("marca Inicio también cuando Vercel genera la portada como /index", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/index", "/")).toBe(true);
    expect(isActive("/chollos", "/")).toBe(false);
  });
});

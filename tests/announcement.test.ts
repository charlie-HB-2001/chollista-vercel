import { afterEach, describe, expect, it, vi } from "vitest";
import { AFFILIATE_STATEMENT, announcement } from "@/lib/admin/announcement";

const deal = { headline: "Cámara Tapo C200", summary: "Vigila la casa desde el móvil.", highlights: ["Gira", "Ve de noche"], valid_until: "2026-12-26T22:59:00Z" };
const product = { slug: "tapo-c200", asin: "B07XLML2YS" };
afterEach(() => vi.unstubAllEnvs());

describe("texto para compartir un chollo", () => {
  it("lleva a la web, con la fecha de fin en hora de Madrid y sin enlace a Amazon", () => {
    const text = announcement(deal, product, "web")!;
    expect(text).toContain("• Gira\n• Ve de noche");
    expect(text).toContain("26 dic 2026, 23:59");
    expect(text).toMatch(/https?:\/\/\S+\/producto\/tapo-c200/);
    expect(text).not.toContain("amazon.es");
    expect(text).toContain("#publicidad");
  });

  it("omite lo que no se sabe, sin dejar huecos", () => {
    const text = announcement({ headline: "Titular", summary: null, highlights: [], valid_until: null }, product, "web")!;
    expect(text).not.toContain("Hasta el");
    expect(text).not.toContain("\n\n\n");
  });

  it("con enlace a Amazon usa la etiqueta propia y la declaración literal", () => {
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "prueba-21");
    const text = announcement(deal, product, "amazon")!;
    expect(text).toContain("https://www.amazon.es/dp/B07XLML2YS?tag=prueba-21");
    expect(text).toContain(AFFILIATE_STATEMENT);
  });

  it("sin ASIN o sin etiqueta propia no hay texto con enlace a Amazon", () => {
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "prueba-21");
    expect(announcement(deal, { ...product, asin: null }, "amazon")).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "");
    expect(announcement(deal, product, "amazon")).toBeNull();
  });
});

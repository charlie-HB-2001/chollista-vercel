import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { isReyesSeason, reyesSections } from "@/data/reyes";

describe("Ideas para Reyes", () => {
  it("solo enlaza productos del catálogo, sin repetirlos", () => {
    const slugs = reyesSections.flatMap((s) => s.products.map((p) => p.slug));
    expect(slugs.filter((slug) => !products.some((p) => p.slug === slug))).toEqual([]);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("no lleva fechas, precios, plazos ni nada que haya que corregir cada año", () => {
    const text = reyesSections.flatMap((s) => [s.title, s.tip, ...s.products.map((p) => p.why)]).join("\n");
    expect(text).not.toMatch(/20\d\d|\benero\b|diciembre|€|euros|descuento|rebaja|quedan|llega antes|hemos probado|recomendamos/i);
  });

  it("se anuncia del 10 de diciembre al 6 de enero, hora de Madrid, todos los años", () => {
    const at = (iso: string) => isReyesSeason(Date.parse(iso));
    expect([at("2026-12-09T22:59:00Z"), at("2026-12-09T23:00:00Z"), at("2026-12-31T23:30:00Z"), at("2027-01-06T22:59:00Z"), at("2027-01-06T23:00:00Z"), at("2027-07-01T12:00:00Z"), at("2027-12-20T12:00:00Z")]).toEqual([false, true, true, true, false, false, true]);
  });
});

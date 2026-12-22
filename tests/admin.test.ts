import { describe, expect, it } from "vitest";
import { FormReader, fromLocalInput, parseAsinOrUrl, readDeal, readHighlights, readProduct, slugify, toLocalInput } from "@/lib/admin/forms";
import { dealStatus, reviewReason } from "@/lib/admin/labels";

const reader = (values: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) form.set(k, v);
  return new FormReader(form);
};
const product = { name: "Cámara", description: "Con visión nocturna.", category_id: "tecnologia" };

describe("formularios del panel", () => {
  it("interpreta la hora de Madrid en invierno y en verano, y la devuelve igual", () => {
    expect(fromLocalInput("2026-12-24T23:59")).toEqual({ ok: true, value: "2026-12-24T22:59:00.000Z" });
    expect(fromLocalInput("2027-07-01T10:00")).toEqual({ ok: true, value: "2027-07-01T08:00:00.000Z" });
    expect(toLocalInput("2027-07-01T08:00:00+00:00")).toBe("2027-07-01T10:00");
    expect(toLocalInput(null)).toBe("");
  });

  it("rechaza fechas y horas que no existen", () => {
    // El 28 de marzo de 2027 los relojes pasan de las 2:00 a las 3:00.
    for (const text of ["2026-02-30T10:00", "2026-12-24", "mañana", "2027-03-28T02:30"]) expect(fromLocalInput(text).ok).toBe(false);
  });

  it("saca el ASIN de una dirección y descarta la etiqueta de afiliado ajena", () => {
    expect(parseAsinOrUrl("https://www.amazon.es/algo/dp/B07XLML2YS?tag=otro-21")).toEqual({ ok: true, value: "B07XLML2YS" });
    expect(parseAsinOrUrl("B07XLML2YS")).toEqual({ ok: true, value: "B07XLML2YS" });
    for (const text of ["https://amzn.to/abc", "https://www.amazon.com/dp/B07XLML2YS", "b07xlml2ys", "amazon.es/dp/B07XLML2YS"]) expect(parseAsinOrUrl(text).ok).toBe(false);
  });

  it("acepta una ficha correcta y deja vacío lo opcional", () => {
    const f = reader({ ...product, keywords: "wifi, cámara , wifi," });
    expect(readProduct(f, ["tecnologia"])).toEqual({ ...product, brand: null, subcategory: null, keywords: ["wifi", "cámara"], review_notes: null });
    expect(f.valid).toBe(true);
  });

  it("señala a la vez todos los campos incorrectos de una ficha", () => {
    const f = reader({ name: " ", description: "Mira https://example.com", category_id: "inventada", brand: "x".repeat(81), keywords: "www.example.com" });
    readProduct(f, ["tecnologia"]);
    expect(Object.keys(f.errors).sort()).toEqual(["brand", "category_id", "description", "keywords", "name"]);
  });

  it("no deja enlaces en los textos de un chollo ni más de 6 puntos", () => {
    const f = reader({ headline: "Oferta amzn.to/abc", category_id: "tecnologia", valid_until: "ayer", highlights: "a\nb\nc\nd\ne\nf\ng" });
    readDeal(f, ["tecnologia"]);
    readHighlights(f);
    expect(Object.keys(f.errors).sort()).toEqual(["headline", "highlights", "valid_until"]);
  });

  it("valida identificadores, números y precios", () => {
    const f = reader({ id: "1 or true", orden: "1.5", precio: "1.299", vacio: "" });
    f.id("id");
    f.integer("orden", { min: 0, max: 10 });
    f.price("precio");
    expect(f.price("vacio")).toBeNull();
    expect(Object.keys(f.errors).sort()).toEqual(["id", "orden", "precio"]);
  });

  it("no confunde un archivo con un texto", () => {
    const form = new FormData();
    form.set("name", new File(["x"], "x.txt"));
    const f = new FormReader(form);
    f.text("name", { max: 10 });
    expect(f.errors.name).toBe("Es obligatorio");
  });

  it("crea direcciones válidas a partir del título", () => {
    expect(slugify("  Cámara Tapo C200 — ¡Oferta! ")).toBe("camara-tapo-c200-oferta");
    expect(slugify("¡¡!!")).toBe("");
    expect(slugify("palabra ".repeat(30))).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("tiene un nombre para cada estado y motivo", () => {
    expect(dealStatus.unavailable.label).toBe("Retirado");
    for (const label of Object.values(reviewReason)) expect(label).not.toMatch(/_/);
  });
});

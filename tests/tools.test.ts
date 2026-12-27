import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { guideBySlug, type GuideBlock } from "@/data/guides";
import { products } from "@/data/products";
import { toolPath, tools } from "@/data/tools";
import { POINTS } from "@/lib/dropshipping";
import { coolingPower, heatingPower } from "@/lib/calculators";

const textOf = (b: GuideBlock): string[] => ("p" in b ? [b.p] : "note" in b ? [b.note] : "list" in b ? b.list : "steps" in b ? b.steps : [b.table.caption, ...b.table.head, ...b.table.rows.flat()]);
const table = (slug: string, caption: string) => {
  const found = tools.find((t) => t.slug === slug)!.sections.flatMap((s) => s.blocks).find((b) => "table" in b && b.table.caption.startsWith(caption));
  return found && "table" in found ? found.table.rows : [];
};

describe("herramientas", () => {
  it.each(tools.map((t) => [t.slug, t] as const))("%s cabe en los resultados de Google y sus enlaces existen", (_, t) => {
    expect(t.metaTitle.length).toBeLessThanOrEqual(60);
    expect(t.description.length).toBeGreaterThanOrEqual(100);
    expect(t.description.length).toBeLessThanOrEqual(160);
    expect(t.faqs.length).toBeGreaterThan(2);
    for (const slug of t.guides) expect(guideBySlug(slug), slug).toBeDefined();
    for (const { slug } of t.products) expect(products.some((p) => p.slug === slug), slug).toBe(true);
    for (const s of t.sources) expect(s.url).toMatch(/^https:\/\/(?!([\w-]+\.)*(amazon|amzn)\.)/);
    for (const b of t.sections.flatMap((s) => s.blocks)) if ("table" in b) for (const row of b.table.rows) expect(row.length).toBe(b.table.head.length);
  });

  it("los textos no prometen pruebas ni opiniones", () => {
    for (const t of tools) {
      const text = [t.title, t.description, t.intro, ...t.sections.flatMap((s) => [s.title, ...s.blocks.flatMap(textOf)]), ...t.faqs.flatMap((f) => [f.question, f.answer]), ...t.products.map((p) => p.why)].join("\n");
      expect(text, t.slug).not.toMatch(/hemos (probado|analizado)|nuestra experiencia|el mejor del mercado|estrellas|chollazo| — |undefined/i);
    }
  });

  it("están todas en el mapa del sitio, y el papelito no", async () => {
    const urls = (await sitemap()).map((e) => new URL(e.url).pathname);
    expect(urls).toEqual(expect.arrayContaining(["/herramientas", ...tools.map(toolPath)]));
    expect(urls.filter((u) => /papelito|calculadoras/.test(u))).toEqual([]);
  });

  it("la tabla de puntos del detector dice lo mismo que el código", () => {
    const { delivery, address, price } = POINTS;
    const points = table("detector-dropshipping", "Puntos").map((row) => Number(row[1]));
    expect(points).toEqual([delivery.lento, delivery.medio, address["no-consta"], address.fuera, price["3"], price["2"], price["1.5"], POINTS.shipper, POINTS.brand, POINTS.reviews, POINTS.title, POINTS.since]);
  });

  it("las tablas de potencia dicen lo mismo que la calculadora", () => {
    const es = (n: number) => new Intl.NumberFormat("es-ES", { useGrouping: "always" }).format(n);
    const cold = table("potencia-por-metro-cuadrado", "Aire");
    expect(cold.length).toBeGreaterThan(3);
    for (const [area, watts, frigorias] of cold) {
      const r = coolingPower(area.replace(" m²", ""), "2,5", "normal", 2, false)!;
      expect([watts, frigorias], area).toEqual([`${es(r.watts)} W`, es(r.frigorias)]);
    }
    const heat = table("potencia-por-metro-cuadrado", "Calefacción");
    for (const [level, , ...cells] of heat)
      cells.forEach((cell, i) => {
        const [low, high] = heatingPower(["15", "25"][i], "2,5", level.toLowerCase() as "bueno")!;
        expect(cell, level).toBe(low === high ? `${es(low)} W` : `${es(low)} a ${es(high)} W`);
      });
  });
});

import { describe, expect, it } from "vitest";
import { categoryAdvice } from "@/data/category-advice";
import { categoryGroups } from "@/data/category-groups";
import { guidePath, guides, guidesOfGroup } from "@/data/guides";
import { products } from "@/data/products";
import { productPath } from "@/lib/site";

describe("consejos de las categorías", () => {
  it.each(categoryGroups.map((g) => [g.name, g] as const))("%s: resumen con el largo justo y enlaces que existen", (_, g) => {
    const { metaDescription, points } = categoryAdvice[g.id];
    expect(metaDescription.length).toBeGreaterThanOrEqual(100);
    expect(metaDescription.length).toBeLessThanOrEqual(160);
    const text = points.map((p) => p.text).join("\n");
    expect(text).not.toMatch(/€|hemos probado|el mejor|estrellas|undefined/i);
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(([, href]) => href);
    const known = new Set([...guides.map(guidePath), ...products.map(productPath)]);
    for (const href of links) expect(known).toContain(href);
    // Cada guía de la categoría se cita desde sus consejos.
    for (const guide of guidesOfGroup(g.id)) expect(links).toContain(guidePath(guide));
  });
});

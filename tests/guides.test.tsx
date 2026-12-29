import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GuideBlocks, GuideText } from "@/components/guide-blocks";
import { categoryGroups, groupOf } from "@/data/category-groups";
import { guideBySlug, guidePath, guides, guideSections, guidesOfGroup, relatedGuides, type GuideBlock } from "@/data/guides";
import { products } from "@/data/products";
import { toolPath, tools } from "@/data/tools";

const textOf = (b: GuideBlock): string[] => ("p" in b ? [b.p] : "note" in b ? [b.note] : "list" in b ? b.list : "steps" in b ? b.steps : [b.table.caption, ...b.table.head, ...b.table.rows.flat()]);
const bodyOf = (g: (typeof guides)[number]) => [g.title, g.metaTitle, g.description, g.answer, ...g.sections.flatMap((s) => [s.title, ...s.blocks.flatMap(textOf)]), ...g.products.map((p) => p.why)];

describe("guías", () => {
  it("cada una tiene dirección, título y resumen propios", () => {
    for (const key of ["slug", "title", "metaTitle", "description"] as const) expect(new Set(guides.map((g) => g[key])).size, key).toBe(guides.length);
    for (const g of guides) expect(g.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(guides.map((g) => [g.slug, g] as const))("%s cabe en los resultados y cita sus fuentes", (_, g) => {
    expect(g.metaTitle.length).toBeLessThanOrEqual(60);
    expect(g.description.length).toBeGreaterThanOrEqual(100);
    expect(g.description.length).toBeLessThanOrEqual(160);
    expect(g.sources.length).toBeGreaterThan(0);
    // Nada de Amazon entre las fuentes: su web no se lee.
    for (const s of g.sources) expect(s.url).toMatch(/^https:\/\/(?!([\w-]+\.)*(amazon|amzn)\.)/);
    expect(g.reviewedAt >= g.publishedAt).toBe(true);
  });

  it.each(guides.map((g) => [g.slug, g] as const))("%s no promete pruebas, opiniones ni ofertas", (_, g) => {
    const text = bodyOf(g).join("\n");
    expect(text).not.toMatch(/hemos (probado|analizado|comprobado)(?! ninguna)|nuestra experiencia|el mejor del mercado|estrellas|valoraci[oó]n|a buen precio|chollazo/i);
    // Las guías no admiten negritas: los asteriscos saldrían en la página.
    expect(text).not.toMatch(/ — |\*\*|undefined|TODO:|lorem ipsum/);
  });

  it("las tablas tienen las mismas columnas en todas sus filas", () => {
    for (const g of guides)
      for (const b of g.sections.flatMap((s) => s.blocks)) if ("table" in b) for (const row of b.table.rows) expect(row.length, `${g.slug}: ${row[0]}`).toBe(b.table.head.length);
  });

  it("los productos existen y son de la categoría de la guía", () => {
    for (const g of guides)
      for (const { slug } of g.products) {
        const product = products.find((p) => p.slug === slug);
        expect(product, `${g.slug}: ${slug}`).toBeDefined();
        expect(groupOf(product!.categoryId)).toBe(g.group);
      }
  });

  it("los enlaces entre guías llevan a páginas que existen", () => {
    const known = new Set([...tools.map(toolPath), "/chollos", "/favoritos", "/transparencia", ...categoryGroups.map((g) => `/categoria/${g.id}`), ...guides.map(guidePath)]);
    for (const g of guides) for (const [, href] of bodyOf(g).join("\n").matchAll(/\]\(([^)]+)\)/g)) expect(known, `${g.slug}: ${href}`).toContain(href);
  });

  it("todas las categorías tienen al menos una", () => {
    for (const c of categoryGroups) expect(guidesOfGroup(c.id).length, c.id).toBeGreaterThan(0);
  });

  it("el índice por apartados las tiene todas una vez y en el mismo orden", () => {
    expect(guideSections.flatMap((s) => s.guides)).toEqual(guides);
    expect(guideSections.every((s) => s.guides.length > 0)).toBe(true);
    expect(new Set(guideSections.map((s) => s.id)).size).toBe(guideSections.length);
  });

  it("para seguir leyendo propone otras, primero las de su categoría", () => {
    const guide = guideBySlug("cuanto-consume-un-calefactor")!;
    const related = relatedGuides(guide);
    expect(related).toHaveLength(3);
    expect(related).not.toContain(guide);
    expect(related[0].group).toBe("hogar");
  });

  it("a todas se llega desde otra guía", () => {
    const reached = new Set(guides.flatMap((g) => relatedGuides(g)).map((g) => g.slug));
    for (const g of guides) expect(reached, g.slug).toContain(g.slug);
  });

  it("solo convierte en enlace las rutas de la propia web", () => {
    expect(renderToStaticMarkup(<GuideText>{"Mira [esto](/chollos) y [esto otro](https://example.com)"}</GuideText>)).toMatch(/^Mira <a [^>]*href="\/chollos"[^>]*>esto<\/a> y \[esto otro\]\(https:\/\/example\.com\)$/);
  });
});

describe("tablas de las guías en el móvil", () => {
  const html = (head: string[], row: string[]) => renderToStaticMarkup(<GuideBlocks blocks={[{ table: { caption: "Prueba", head, rows: [row] } }]} />);

  it("con frases y tres columnas, cada dato lleva delante el nombre de su columna", () => {
    const out = html(["", "Portátil", "¿Importa?"], ["Depósito", "Pequeño: hay que rellenarlo", "Sí"]);
    expect(out).toMatch(/sm:hidden">Portátil: <\/span>Pequeño/);
    expect(out).toMatch(/sm:hidden">¿Importa\? <\/span>Sí/);
  });

  it("con datos cortos o dos columnas sigue siendo una tabla", () => {
    expect(html(["Capacidad", "Wh", "¿Cabe?"], ["5.000 mAh", "18,5 Wh", "Sí"])).not.toContain("sm:hidden");
    expect(html(["Tipo", "Qué comprobar"], ["Peluches", "Que ojos, nariz y costuras estén firmes"])).not.toContain("sm:hidden");
  });

  it("no separa una cantidad de su unidad", () => {
    expect(html(["Capacidad", "Wh"], ["5.000 mAh", "18,5 Wh"])).toContain('nowrap">5.000 mAh</span>');
  });
});

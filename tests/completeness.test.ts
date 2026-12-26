import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { alikeTo, differentNote, missing, possibleDuplicates } from "@/lib/admin/completeness";

const sheet = { brand: "Marca", description: "Texto propio.", category_id: "cocina", keywords: ["té"], status: "active", link_status: "resolved" } as const;
const complete = { ...sheet, keywords: [...sheet.keywords] };

describe("qué le falta a una ficha", () => {
  it("no señala nada en una ficha completa ni en una archivada", () => {
    expect(missing(complete)).toEqual([]);
    expect(missing({ ...complete, brand: null, status: "archived" })).toEqual([]);
  });

  it("señala cada dato que falta", () => {
    expect(missing({ ...complete, brand: "", description: "Lo hemos elegido en Amazon. Consulta allí su precio, sus características y las opiniones.", category_id: "otros", keywords: [], link_status: "pending_review" })).toEqual(["enlace", "descripcion", "categoria", "marca", "palabras"]);
  });

  it("reconoce las descripciones que se ponen solas, tal como están escritas en su origen", () => {
    const sources = ["supabase/migrations/0007_grupo.sql", "src/app/admin/_acciones/enlaces.ts"].map((f) => readFileSync(f, "utf8"));
    for (const text of sources) {
      const ending = /Consulta [^.'"]+\./.exec(text)![0];
      expect(missing({ ...complete, description: `Algo antes. ${ending}` }), ending).toEqual(["descripcion"]);
    }
  });
});

describe("posibles duplicados", () => {
  let n = 0;
  const product = (name: string, extra = {}) => ({ id: `id-${++n}`, name, brand: null, asin: `B0PRUEBA${String(n).padStart(2, "0")}`, status: "active" as const, review_notes: null, ...extra });
  const names = (list: ReturnType<typeof product>[]) => possibleDuplicates(list).map((pair) => pair.map((p) => p.name));

  it("encuentra el mismo producto con otro ASIN, sin importar tildes ni orden", () => {
    expect(names([product("Freidora de aire Cosori 5,5 L"), product("Cosori freidora de aire 5.5 L"), product("Sartén antiadherente")])).toEqual([["Freidora de aire Cosori 5,5 L", "Cosori freidora de aire 5.5 L"]]);
  });

  it("no junta tamaños ni cantidades distintas", () => {
    expect(names([product("Cable USB C trenzado 1 m"), product("Cable USB C trenzado 2 m"), product("Cable USB C trenzado")])).toEqual([]);
  });

  it("no propone lo archivado ni lo que una persona ha dicho que es distinto", () => {
    const a = product("Botella térmica de acero");
    const b = product("Botella térmica acero");
    expect(names([a, b])).toHaveLength(1);
    expect(names([a, { ...b, status: "archived" as never }])).toEqual([]);
    expect(names([a, { ...b, review_notes: `Una nota\n${differentNote(a.asin)}` as never }])).toEqual([]);
  });

  it("avisa de lo nuevo que se parece a algo del catálogo o de la misma lista, y no de lo que ya estaba repetido", () => {
    const old = product("Freidora de aire Cosori 5,5 L");
    const twins = [product("Botella térmica de acero"), product("Botella térmica acero")];
    const fresh = (asin: string, name: string) => ({ asin, name, brand: null });
    const found = alikeTo([fresh("N1", "Cosori freidora de aire 5.5 L"), fresh("N2", "Alfombra pasillo gris"), fresh("N3", "Alfombra gris pasillo"), fresh("N4", "Sartén honda")], [old, ...twins]);
    expect(Object.fromEntries(found)).toEqual({ N1: { name: old.name, productId: old.id }, N2: { name: "Alfombra gris pasillo", productId: null }, N3: { name: "Alfombra pasillo gris", productId: null } });
  });

  it("tarda poco con miles de productos", () => {
    const words = ["taza", "silla", "mesa", "cuchara", "libro", "funda", "correa", "soporte", "bolsa", "manta"];
    const many = Array.from({ length: 3000 }, (_, i) => product(`${words[i % 10]} ${words[(i >> 3) % 10]} modelo${i} serie${i % 700}`));
    const start = performance.now();
    possibleDuplicates(many);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});

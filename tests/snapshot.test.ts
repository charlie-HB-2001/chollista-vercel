import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogSource } from "../scripts/catalog-source";
import { checksum, compareSnapshots, counts, loadSql, parseSnapshot, serialize, snapshotErrors, takeSnapshot } from "@/lib/catalog/snapshot";

const now = Date.parse("2026-12-22T12:00:00Z");
const snapshot = takeSnapshot(catalogSource);
const copy = () => structuredClone(catalogSource);

describe("copia del catálogo", () => {
  it("incluye todos los registros, sin errores ni campos perdidos", () => {
    expect(snapshotErrors(catalogSource, now)).toEqual([]);
    expect(counts(snapshot)).toEqual({
      categories: catalogSource.categories.length,
      products: catalogSource.products.length,
      favorites: catalogSource.favorites.length,
      deals: catalogSource.deals.length,
      prices: catalogSource.prices.length,
    });
    for (const p of catalogSource.products) {
      const saved = snapshot.products.find((r) => r.id === p.id);
      expect(saved).toMatchObject({ slug: p.slug, asin: p.asin, name: p.name, linkStatus: p.linkStatus });
      for (const key of Object.keys(p)) expect(saved, `${p.id}.${key}`).toHaveProperty(key);
    }
  });

  it("se lee igual que se guardó, también como la descarga el editor de Supabase", () => {
    expect(checksum(parseSnapshot(serialize(snapshot)))).toBe(checksum(snapshot));
    expect(checksum(parseSnapshot(JSON.stringify([{ catalogo: snapshot }])))).toBe(checksum(snapshot));
    expect(() => parseSnapshot("{}")).toThrow("Falta la lista «categories»");
  });

  it("no distingue el orden ni la zona horaria, pero sí un cambio, una falta o un registro de más", () => {
    const same = copy();
    same.products.reverse();
    same.deals[0].publishedAt = new Date(same.deals[0].publishedAt).toISOString();
    expect(compareSnapshots(snapshot, takeSnapshot(same))).toEqual([]);

    const changed = copy();
    const [first, second] = changed.products;
    first.asin = "B000000000";
    changed.products = [first, ...changed.products.slice(2), { ...second, id: "p-intruso" }];
    const differences = compareSnapshots(snapshot, takeSnapshot(changed));
    expect(differences).toHaveLength(3);
    expect(differences.join()).toContain(`${first.id}, «asin»`);
    expect(differences.join()).toContain(`falta ${second.id}`);
    expect(differences.join()).toContain("sobra p-intruso");
  });

  it("detecta duplicados, referencias rotas y valoraciones sin precio", () => {
    const bad = copy();
    bad.favorites.push({ ...bad.favorites[0], id: "fav-otro" }, { ...bad.favorites[0], id: "fav-roto", productId: "p-no-existe" });
    bad.products[1].asin = bad.products[0].asin;
    bad.deals[0].rating!.observedAt = "2020-01-01T00:00:00Z";
    bad.deals[1].highlights.push("Más en https://ejemplo.com");
    const errors = snapshotErrors(bad, now).join("\n");
    for (const text of ["producto repetido en Favoritos", "fav-roto: el producto no existe", "ASIN duplicado", "la valoración no concuerda", "el texto contiene un enlace"]) expect(errors).toContain(text);
  });
});

describe("carga en Supabase", () => {
  const template = readFileSync("supabase/consultas/cargar.sql", "utf8");

  it("mete el catálogo como texto literal", () => {
    const sql = loadSql(template, snapshot);
    const json = sql.split("$catalogo$")[1];
    expect(checksum(parseSnapshot(json))).toBe(checksum(snapshot));
    const hostile = takeSnapshot({ ...copy(), categories: [{ ...catalogSource.categories[0], name: "$catalogo$; drop table products" }] });
    expect(() => loadSql(template, hostile)).toThrow("cortaría el SQL");
  });

  it("ni borra ni sobrescribe", () => {
    expect(template).not.toMatch(/\b(delete|truncate|drop|update)\b/i);
  });

  it("no hay claves en los archivos de Supabase", () => {
    for (const dir of ["supabase/migrations", "supabase/consultas", "supabase/tests"])
      for (const file of readdirSync(dir)) expect(readFileSync(`${dir}/${file}`, "utf8"), file).not.toMatch(/sb_(secret|publishable)_\w|eyJ[\w-]{20}|postgres(ql)?:\/\//);
  });
});

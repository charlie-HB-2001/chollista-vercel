import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deals } from "@/data/deals";
import { latestPrice, prices, pricingFromRecord } from "@/data/prices";
import { productById, products } from "@/data/products";
import { importReport, planImport, readCsv, readJson, type ImportOptions } from "@/lib/catalog/import";
import { qualityReport } from "@/lib/catalog/quality";
import { loadCatalog, restoreCatalog, saveCatalog } from "@/lib/catalog/storage";
import { isIsoDate, parseAmazonUrl, parseCategory, parseDate, parsePrice, validateAsin, validateCatalog, validatePrice, validateProduct } from "@/lib/catalog/validators";
import { isExpired } from "@/lib/ending";

const now = new Date("2026-12-21T20:00:00Z");
const tapo = productById["p-tapo-c200"];
const record = prices[0];

describe("validadores", () => {
  it("ASIN", () => {
    expect(validateAsin(" B07XLML2YS ")).toEqual({ ok: true, value: "B07XLML2YS" });
    for (const bad of ["", "b07xlml2ys", "B07XLML2Y", "B07XLML2YSS", "B07-LML2YS"]) expect(validateAsin(bad).ok, bad).toBe(false);
  });

  it("URL de Amazon España: admite las formas habituales y quita el código ajeno", () => {
    for (const u of [
      "https://www.amazon.es/dp/B07XLML2YS",
      "http://amazon.es/dp/B07XLML2YS/",
      "https://www.amazon.es/TP-Link-C%C3%A1mara/dp/B07XLML2YS/ref=sr_1_1?keywords=x",
      "https://www.amazon.es/gp/product/B07XLML2YS?tag=otro-21",
      "https://www.amazon.es/gp/aw/d/B07XLML2YS",
      "https://www.amazon.es/-/es/dp/B07XLML2YS",
      "https://www.amazon.es/-/en/TP-Link/dp/B07XLML2YS/ref=x",
      "https://www.amazon.es/-/pt/gp/product/B07XLML2YS",
      "https://www.amazon.es/dp/product/B07XLML2YS",
    ]) expect(parseAmazonUrl(u), u).toMatchObject({ ok: true, value: { asin: "B07XLML2YS", canonicalUrl: "https://www.amazon.es/dp/B07XLML2YS" } });
    const tagged = parseAmazonUrl("https://www.amazon.es/Camara/dp/B07XLML2YS/ref=as_li_tl?tag=otro-21&linkCode=ll1");
    expect(tagged).toMatchObject({ value: { sourceUrl: "https://www.amazon.es/Camara/dp/B07XLML2YS", hadAffiliateTag: true } });
    expect(parseAmazonUrl("https://www.amazon.es/-/es/Camara/dp/product/B07XLML2YS")).toMatchObject({ value: { sourceUrl: "https://www.amazon.es/Camara/dp/B07XLML2YS" } });
  });

  it("URL: rechaza otros dominios, acortadores y páginas que no son fichas", () => {
    for (const u of [
      "https://www.amazon.com/dp/B07XLML2YS",
      "https://www.amazon.es.ejemplo.com/dp/B07XLML2YS",
      "https://www.amazon.es@ejemplo.com/dp/B07XLML2YS",
      "https://ejemplo.com/?u=https://www.amazon.es/dp/B07XLML2YS",
      "https://amzn.to/abc", "https://amzlink.to/abc",
      "https://www.amazon.es/s?k=camara", "https://www.amazon.es/s?u=/dp/B07XLML2YS", "https://www.amazon.es/-/es/s/B07XLML2YS", "https://www.amazon.es/dp/B07XLML2YSX",
      "javascript:alert(1)", "amazon.es/dp/B07XLML2YS", "",
    ]) expect(parseAmazonUrl(u).ok, u).toBe(false);
  });

  it("categoría por identificador o nombre", () => {
    expect(parseCategory("Limpieza y hogar")).toEqual({ ok: true, value: "limpieza-hogar" });
    expect(parseCategory("tecnologia")).toEqual({ ok: true, value: "tecnologia" });
    expect(parseCategory("Jardín").ok).toBe(false);
  });

  it("precio en formato español, sin adivinar los ambiguos", () => {
    expect(["24,95", "24.95", "1.299,00 €", "30"].map((p) => parsePrice(p))).toEqual([24.95, 24.95, 1299, 30].map((value) => ({ ok: true, value })));
    for (const bad of ["1.299", "0", "-5", "gratis", "12,345", ""]) expect(parsePrice(bad).ok, bad).toBe(false);
  });

  it("fechas reales", () => {
    expect(parseDate("5/12/2026")).toEqual({ ok: true, value: "2026-12-05" });
    for (const bad of ["2026-02-30", "31/02/2026", "ayer", "2026-13-01"]) expect(parseDate(bad).ok, bad).toBe(false);
    expect(isIsoDate("2026-12-21", { withTime: true })).toBe(false);
    expect(isIsoDate("2026-12-21T10:00:00+01:00", { withTime: true })).toBe(true);
  });

  it("ficha incoherente", () => {
    expect(validateProduct(tapo)).toEqual([]);
    expect(validateProduct({ ...tapo, name: " " })).toContain("falta el título");
    expect(validateProduct({ ...tapo, description: "Compra en https://amzn.to/x" })).toContain("la descripción contiene un enlace");
    expect(validateProduct({ ...tapo, linkStatus: "verified" })).toContain("un enlace verificado necesita una comprobación manual");
    expect(validateProduct({ ...tapo, verification: null })).toHaveLength(1);
    expect(validateProduct({ ...tapo, source: { ...tapo.source, url: "https://www.amazon.es/dp/B0DJGCX6Q2" } })).toContain("la URL de origen y el ASIN no coinciden");
    expect(validateProduct({ ...tapo, image: { src: "https://m.media-amazon.com/x.jpg", alt: "x", source: "amazon_api" } })).toHaveLength(1);
  });

  it("precio incoherente", () => {
    expect(validatePrice(record, now.getTime())).toEqual([]);
    expect(validatePrice({ ...record, previousPrice: 10 }, now.getTime())).toHaveLength(1);
    expect(validatePrice({ ...record, observedAt: "2026-12-25" }, now.getTime())).toHaveLength(1);
    expect(validatePrice({ ...record, source: "amazon_api" as never }, now.getTime())).toHaveLength(1);
    expect(validatePrice({ ...record, verifiedAt: "2026-12-14T10:00:00Z" }, now.getTime())).toHaveLength(1);
  });

  it("duplicados y referencias rotas", () => {
    expect(validateCatalog([...products, tapo], prices, deals, now.getTime())).toEqual(expect.arrayContaining(["ASIN duplicado: B07XLML2YS", "slug duplicado: tapo-c200"]));
    expect(validateCatalog(products, [{ ...record, productId: "p-no-existe" }], deals, now.getTime())).toContain(`${record.id}: el producto no existe`);
  });
});

describe("historial de precios", () => {
  it("usa el registro más reciente aunque cambie la zona horaria", () => {
    const older = { ...record, id: "a", observedAt: "2026-12-20T10:00:00+01:00" };
    const newer = { ...record, id: "b", observedAt: "2026-12-20T09:30:00Z" };
    expect(latestPrice(record.dealId!, [newer, older])?.id).toBe("b");
    expect(latestPrice("otro", [newer])).toBeNull();
  });
  it("calcula el descuento solo con datos verificados", () => {
    expect(pricingFromRecord(record).discountPercent).toBeNull();
    const verified = { ...record, source: "manual_verified" as const, verifiedAt: "2026-12-14T10:00:00Z" };
    expect(pricingFromRecord(verified).discountPercent).toBe(38);
    expect(pricingFromRecord({ ...verified, previousPrice: null }).discountPercent).toBeNull();
  });
  it("un chollo caduca solo si tiene fecha confirmada", () => {
    expect(isExpired({ validUntil: null }, now.getTime())).toBe(false);
    expect(isExpired({ validUntil: "2026-12-21T19:59:00Z" }, now.getTime())).toBe(true);
    expect(isExpired({ validUntil: "2026-12-21T23:59:00+01:00" }, now.getTime())).toBe(false);
  });
});

describe("importación", () => {
  const HEAD = "titulo;marca;descripcion;categoria;asin;url;precio;precio_anterior;fecha_precio;fuente\n";
  const run = (csv: string, opts: Partial<ImportOptions> = {}, current = { products, prices }) => planImport(readCsv(HEAD + csv), current, { now, ...opts });
  const NEW = "Lámpara LED;Acme;Lámpara de mesa.;tecnologia;B000000001;;;;;Lista de Carlos";

  it("añade un producto nuevo sin publicarlo ni darlo por comprobado", () => {
    const plan = run("Lámpara LED;Acme;Lámpara de mesa.;Tecnología;;https://www.amazon.es/dp/B000000001?tag=otro-21;19,95;29,95;20/12/2026;Lista de Carlos");
    expect(plan.rows[0].outcome).toBe("created");
    expect(plan.products.at(-1)).toMatchObject({ id: "p-acme-lampara-led", asin: "B000000001", status: "pending_review", linkStatus: "pending_review", verification: null, source: { type: "import", url: "https://www.amazon.es/dp/B000000001" } });
    expect(plan.prices.at(-1)).toMatchObject({ dealId: null, price: 19.95, previousPrice: 29.95, verifiedAt: null, observedAt: "2026-12-20" });
    expect(JSON.stringify(plan.products)).not.toContain("otro-21");
    expect(validateCatalog(plan.products, plan.prices, deals, now.getTime())).toEqual([]);
    expect(products).toHaveLength(45);
  });

  it("detecta duplicados por ASIN y por URL dentro del archivo", () => {
    const plan = run(`${NEW}\nOtra;Acme;Texto.;tecnologia;;https://www.amazon.es/x/dp/B000000001/ref=y;;;;Lista`);
    expect(plan.rows.map((r) => r.outcome)).toEqual(["created", "rejected"]);
    expect(plan.rows[1].messages).toContain("Repite el producto de la fila 2");
  });

  it("una fila rechazada no bloquea la siguiente con el mismo ASIN", () => {
    expect(run(`;Acme;Texto.;tecnologia;B000000001;;;;;Lista\n${NEW}`).rows.map((r) => r.outcome)).toEqual(["rejected", "created"]);
  });

  it("las celdas vacías no borran y los cambios necesitan permiso", () => {
    const empty = run("Cámara de vigilancia Tapo C200;;;;B07XLML2YS;;;;;Lista");
    expect(empty.rows[0].outcome).toBe("unchanged");
    expect(empty.products).toEqual(products);
    const change = "Cámara nueva;;;;B07XLML2YS;;;;;Lista";
    const blocked = run(change);
    expect(blocked.rows[0]).toMatchObject({ outcome: "pending" });
    expect(blocked.products).toEqual(products);
    const forced = run(change, { overwrite: true });
    expect(forced.products.find((p) => p.asin === "B07XLML2YS")).toEqual({ ...tapo, name: "Cámara nueva", updatedAt: now.toISOString() });
  });

  it("completa los huecos sin pedir permiso", () => {
    const plan = run("Quickstop Family;Marca X;;;B0F33P8VJ6;;;;;Lista");
    expect(plan.rows[0].outcome).toBe("updated");
    expect(plan.products.find((p) => p.asin === "B0F33P8VJ6")?.brand).toBe("Marca X");
  });

  it("deja pendientes los productos sin identificar y los posibles duplicados", () => {
    const plan = run("Algo;Acme;Texto.;tecnologia;;;;;;Lista\nCámara de vigilancia Tapo C200;TP-Link Tapo;Texto.;tecnologia;B000000002;;;;;Lista");
    expect(plan.rows.map((r) => r.outcome)).toEqual(["pending", "pending"]);
    expect(plan.products).toEqual(products);
  });

  it("rechaza filas incorrectas sin dejar nada a medias", () => {
    const plan = run([
      "Uno;A;Texto.;tecnologia;B000000003;https://www.amazon.es/dp/B000000004;;;;Lista",
      "Dos;A;Texto.;jardin;B000000005;;;;;Lista",
      "Tres;A;Texto.;tecnologia;B000000006;;10;;;Lista",
      "Cuatro;A;Texto.;tecnologia;B000000007;;10;5;20/12/2026;Lista",
      "Cinco;A;Texto.;tecnologia;B000000008;;;;;",
      "Seis;A;;tecnologia;B000000009;;;;;Lista",
      "Siete;A;Texto.;tecnologia;;https://amzn.to/x;;;;Lista",
      "Ocho;A;Texto.;tecnologia;B00000000A",
    ].join("\n"));
    expect(plan.rows.map((r) => r.outcome)).toEqual(Array(8).fill("rejected"));
    expect(plan.rows.every((r) => r.messages.length > 0)).toBe(true);
    expect(plan.products).toEqual(products);
    expect(plan.prices).toEqual(prices);
  });

  it("repetir la misma importación no cambia nada", () => {
    const row = "Lámpara LED;Acme;Lámpara de mesa.;tecnologia;B000000001;;19,95;;20/12/2026;Lista";
    const first = run(row);
    const second = run(row, {}, first);
    expect(second.rows[0].outcome).toBe("unchanged");
    expect(second.products).toEqual(first.products);
    expect(second.prices).toEqual(first.prices);
  });

  it("lee comillas, saltos de línea y separador de coma", () => {
    const rows = readCsv('\uFEFFtitulo,descripcion\r\n"A, ""b""","dos\nlíneas"\r\n\r\nC,D');
    expect(rows).toEqual([{ line: 2, values: { titulo: 'A, "b"', descripcion: "dos\nlíneas" } }, { line: 5, values: { titulo: "C", descripcion: "D" } }]);
    expect(() => readCsv('titulo\n"abierto')).toThrow("comillas");
    expect(() => readCsv("titulo;color\nA;rojo")).toThrow("color");
  });

  it("valida los tipos del JSON", () => {
    const rows = readJson('[{"titulo":"A","precio":9.95,"palabras_clave":["x","y"]},{"titulo":5},"no"]');
    expect(rows[0].values).toEqual({ titulo: "A", precio: "9.95", palabras_clave: "x|y" });
    expect(rows[1].error).toContain("titulo");
    expect(rows[2].error).toBeDefined();
    expect(() => readJson("{}")).toThrow("lista");
  });

  it("la plantilla documentada es válida", () => {
    const plan = planImport(readCsv(readFileSync("docs/plantillas/productos.csv", "utf8")), { products, prices }, { now });
    expect(plan.rows.map((r) => r.outcome)).toEqual(["created"]);
  });

  it("el informe cuenta cada resultado", () => {
    const report = importReport(run(`${NEW}\nAlgo;;;;;;;;;Lista`), { file: "x.csv", now, applied: false });
    expect(report).toContain("- Nuevos: 1");
    expect(report).toContain("- Pendientes: 1");
    expect(report).toContain("simulación");
  });
});

describe("copia y reversión", () => {
  it("guarda una copia y permite volver atrás", () => {
    const root = mkdtempSync(path.join(tmpdir(), "catalogo-"));
    try {
      const paths = { data: root, backups: path.join(root, "copias") };
      writeFileSync(path.join(root, "products.json"), JSON.stringify(products));
      writeFileSync(path.join(root, "prices.json"), JSON.stringify(prices));
      const backup = saveCatalog(paths, { products: products.slice(1), prices: [] }, now);
      expect(loadCatalog(root).products).toHaveLength(products.length - 1);
      const undo = restoreCatalog(paths, backup, now);
      expect(loadCatalog(root)).toEqual({ products, prices });
      expect(undo).not.toBe(backup);
      expect(() => restoreCatalog(paths, path.join(root, "no-existe"), now)).toThrow();
      expect(loadCatalog(root)).toEqual({ products, prices });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("informe de calidad", () => {
  it("cuenta lo que falta y no da nada por comprobado", () => {
    const report = qualityReport({ products: products.slice(0, 3), prices: [], deals: [], favorites: [], now });
    expect(report).toContain("| Título comprobado en Amazon | 0 de 3 |");
    expect(report).toContain("Ninguno: sin duplicados");
  });
});

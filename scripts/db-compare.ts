/**
 * npm run db:compare -- exportado.json [referencia.json]
 * Compara lo que sale de Supabase (supabase/consultas/exportar.sql) con el catálogo
 * de la web, o con una copia anterior: recuentos, ASIN, enlaces y todos los campos.
 */
import { readFileSync } from "node:fs";
import { amazonLinks, checksum, compareSnapshots, counts, parseSnapshot, takeSnapshot } from "@/lib/catalog/snapshot";
import { catalogSource } from "./catalog-source";

try {
  const [file, reference] = process.argv.slice(2);
  if (!file) throw new Error("Uso: npm run db:compare -- exportado.json [referencia.json]");
  const actual = parseSnapshot(readFileSync(file, "utf8"));
  const expected = reference ? parseSnapshot(readFileSync(reference, "utf8")) : takeSnapshot(catalogSource);

  const differences = compareSnapshots(expected, actual);
  const links = amazonLinks(actual);
  const sameLinks = [...amazonLinks(expected)].filter(([id, url]) => links.get(id) === url).length;
  console.log(`Registros: ${JSON.stringify(counts(actual))}`);
  console.log(`Enlaces de Amazon iguales: ${sameLinks} de ${expected.products.length}`);
  if (differences.length) throw new Error(`${differences.length} diferencias:\n${differences.join("\n")}`);
  console.log(`Sin diferencias. Suma de comprobación: ${checksum(actual)}`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}

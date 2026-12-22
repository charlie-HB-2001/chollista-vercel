/**
 * npm run db:export [-- carpeta]
 * Copia de seguridad del catálogo actual y SQL para cargarlo en Supabase. No se conecta a nada.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checksum, counts, loadSql, parseSnapshot, serialize, snapshotErrors, takeSnapshot } from "@/lib/catalog/snapshot";
import { catalogSource } from "./catalog-source";

try {
  const now = new Date();
  const errors = snapshotErrors(catalogSource, now.getTime());
  if (errors.length) throw new Error(`El catálogo tiene errores y no se ha exportado:\n${errors.join("\n")}`);

  const snapshot = takeSnapshot(catalogSource);
  const dir = path.resolve(process.argv[2] ?? `catalog-backups/supabase-${now.toISOString().replace(/[:.]/g, "-")}`);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "catalogo.json");
  writeFileSync(file, serialize(snapshot));
  writeFileSync(path.join(dir, "carga.sql"), loadSql(readFileSync("supabase/consultas/cargar.sql", "utf8"), snapshot));
  // Se vuelve a leer del disco: una copia que no se puede leer no cuenta.
  if (checksum(parseSnapshot(readFileSync(file, "utf8"))) !== checksum(snapshot)) throw new Error("La copia guardada no coincide con el catálogo");
  writeFileSync(path.join(dir, "catalogo.json.sha256"), `${checksum(snapshot)}  catalogo.json\n`);

  console.log(`Copia guardada en ${path.relative(process.cwd(), dir)}`);
  console.log(JSON.stringify({ ...counts(snapshot), asin: snapshot.products.filter((p) => p.asin).length, sha256: checksum(snapshot) }, null, 2));
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}

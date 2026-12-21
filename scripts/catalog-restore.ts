/** npm run catalog:restore -- catalog-backups/<fecha> */
import path from "node:path";
import { defaultPaths, restoreCatalog } from "@/lib/catalog/storage";

try {
  const from = process.argv[2];
  if (!from) throw new Error("Uso: npm run catalog:restore -- catalog-backups/<fecha>");
  const previous = restoreCatalog(defaultPaths(process.cwd()), path.resolve(from), new Date());
  console.log(`Catálogo recuperado. Lo que había antes está en ${path.relative(process.cwd(), previous)}`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}

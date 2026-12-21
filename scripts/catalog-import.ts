/** npm run catalog:import -- productos.csv [--aplicar] [--sobrescribir] */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { deals } from "@/data/deals";
import { importReport, planImport, readCsv, readJson } from "@/lib/catalog/import";
import { defaultPaths, loadCatalog, saveCatalog } from "@/lib/catalog/storage";
import { validateCatalog } from "@/lib/catalog/validators";

try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { aplicar: { type: "boolean" }, sobrescribir: { type: "boolean" } } });
  const file = positionals[0];
  if (!file || positionals.length > 1) throw new Error("Uso: npm run catalog:import -- productos.csv [--aplicar] [--sobrescribir]");
  const kind = path.extname(file).toLowerCase();
  if (kind !== ".csv" && kind !== ".json") throw new Error("El archivo debe ser .csv o .json");

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file));
  } catch (e) {
    if (e instanceof TypeError) throw new Error("El archivo no está en UTF-8. En Excel, guárdalo como «CSV UTF-8»");
    throw e;
  }

  const now = new Date();
  const paths = defaultPaths(process.cwd());
  const plan = planImport(kind === ".csv" ? readCsv(text) : readJson(text), loadCatalog(paths.data), { now, overwrite: values.sobrescribir });
  const errors = validateCatalog(plan.products, plan.prices, deals, now.getTime());
  if (errors.length) throw new Error(`El resultado no sería válido y no se ha guardado:\n${errors.join("\n")}`);

  const changes = plan.rows.some((r) => r.outcome === "created") || JSON.stringify([plan.products, plan.prices]) !== JSON.stringify(Object.values(loadCatalog(paths.data)));
  const applied = Boolean(values.aplicar && changes);
  const backup = applied ? saveCatalog(paths, plan, now) : null;

  const report = importReport(plan, { file: path.basename(file), now, applied });
  const dir = path.join(process.cwd(), "catalog-reports");
  mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `importacion-${now.toISOString().replace(/[:.]/g, "-")}.md`);
  writeFileSync(out, report);
  console.log(report);
  console.log(`Informe guardado en ${path.relative(process.cwd(), out)}`);
  if (backup) console.log(`Para deshacer: npm run catalog:restore -- ${path.relative(process.cwd(), backup)}`);
  else if (changes) console.log("Para guardar los cambios, repite el comando con --aplicar");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}

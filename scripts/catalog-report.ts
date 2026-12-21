/** npm run catalog:report: escribe docs/CALIDAD_DATOS.md. */
import { writeFileSync } from "node:fs";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { prices } from "@/data/prices";
import { products } from "@/data/products";
import { qualityReport } from "@/lib/catalog/quality";
import { validateCatalog } from "@/lib/catalog/validators";

const now = new Date();
writeFileSync("docs/CALIDAD_DATOS.md", qualityReport({ products, prices, deals, favorites, now }));
const errors = validateCatalog(products, prices, deals, now.getTime());
console.log(errors.length ? errors.join("\n") : "Catálogo sin errores. Informe en docs/CALIDAD_DATOS.md");
if (errors.length) process.exitCode = 1;

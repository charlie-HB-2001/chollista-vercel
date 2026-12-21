/**
 * Guarda en src/data/verifications.json las comprobaciones hechas en /verificar.
 *
 *   npm run verificar -- resultado.json     importa un archivo
 *   npm run verificar                       muestra el estado actual
 *
 * No modifica productos, precios originales, enlaces ni ASIN.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { deals } from "../src/data/deals.ts";
import { products } from "../src/data/products.ts";
import { mergeVerifications, type VerificationFile } from "../src/lib/verification.ts";

const file = new URL("../src/data/verifications.json", import.meta.url);
const current = JSON.parse(readFileSync(file, "utf8")) as VerificationFile;
const asinOf = Object.fromEntries(products.map((p) => [p.id, p.asin]));

function summary(v: VerificationFile) {
  const links = Object.values(v.links);
  const prices = Object.values(v.prices);
  console.log(`Enlaces: ${links.filter((l) => l.result === "ok").length} correctos y ${links.filter((l) => l.result === "wrong").length} erróneos de ${products.length}.`);
  console.log(`Chollos: ${prices.filter((p) => p.active).length} con precio comprobado y ${prices.filter((p) => !p.active).length} terminados de ${deals.length}.`);
}

const input = process.argv[2];
if (input) {
  let incoming: unknown;
  try {
    incoming = JSON.parse(readFileSync(input, "utf8"));
  } catch {
    console.error(`No se ha podido leer ${input} como JSON.`);
    process.exit(1);
  }
  const known = { products: asinOf, deals: Object.fromEntries(deals.map((d) => [d.id, asinOf[d.productId] ?? null])) };
  const { data, errors, applied } = mergeVerifications(current, incoming, known, Date.now());
  if (errors.length) {
    console.error(`No se ha guardado nada:\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  console.log(`${applied} comprobaciones guardadas.`);
  summary(data);
} else {
  summary(current);
}

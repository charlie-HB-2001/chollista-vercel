/**
 * npm run check:sources
 *
 * Abre las páginas que citan las guías y los datos del fabricante, y falla si alguna ha
 * desaparecido, diciendo dónde se cita. No comprueba que siga diciendo lo mismo: eso se
 * hace leyéndola (docs/GUIAS.md). Entre las fuentes no hay páginas de Amazon.
 */
import { checkLink, citedSources, type CitedSource, type LinkState } from "@/lib/source-links";

const results: (CitedSource & { result: LinkState })[] = [];
const queue = citedSources();
const total = queue.length;

async function worker() {
  for (let source = queue.shift(); source; source = queue.shift()) {
    let result = await checkLink(source.url);
    if (result.state !== "ok") {
      // Un fallo de un momento no cuenta.
      await new Promise((r) => setTimeout(r, 10_000));
      result = await checkLink(source.url);
    }
    results.push({ ...source, result });
  }
}
await Promise.all(Array.from({ length: 6 }, worker));

const print = (state: "gone" | "unknown", mark: string) => {
  const found = results.flatMap((r) => (r.result.state === state ? [{ ...r, reason: r.result.reason }] : []));
  // «::error::» y «::notice::» hacen que GitHub lo enseñe en el resumen, sin abrir el registro.
  for (const r of found) console.log(`${mark}${r.citedIn.join(" | ")} → ${r.url} (${r.reason})`);
  return found.length;
};
const unknown = print("unknown", "::notice title=No se ha podido comprobar::");
const gone = print("gone", "::error title=Fuente desaparecida::");
console.log(`${total} fuentes: ${total - gone - unknown} abren, ${unknown} sin poder comprobar y ${gone} desaparecidas.`);
if (gone) process.exit(1);

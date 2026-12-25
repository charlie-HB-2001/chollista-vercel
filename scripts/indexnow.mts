/**
 * npm run indexnow -- https://chollista-vercel.vercel.app [todas]
 *
 * Avisa a Bing y a otros buscadores de las páginas con fecha de ayer o de hoy en
 * el mapa del sitio. Con «todas», de todas. Solo contra la web publicada.
 */
import { notifySearchEngines } from "@/lib/indexnow";

const [web, scope] = process.argv.slice(2);
if (!web || !URL.canParse(web) || new URL(web).protocol !== "https:") {
  console.error("Uso: npm run indexnow -- https://dominio [todas]");
  process.exit(2);
}
const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
try {
  const sent = await notifySearchEngines(web, scope === "todas" ? undefined : yesterday);
  console.log(sent ? `Avisados los buscadores de ${sent} páginas.` : "No hay páginas nuevas ni cambiadas.");
} catch (e) {
  // Un aviso perdido no es una avería de la web: se anota en GitHub sin mandar un correo de fallo.
  console.log(`::warning::No se ha podido avisar a los buscadores: ${e instanceof Error ? e.message : "error desconocido"}`);
}

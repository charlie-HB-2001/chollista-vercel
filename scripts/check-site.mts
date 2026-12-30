/**
 * npm run check:site -- https://chollista-vercel.vercel.app
 *
 * Revisa una web en marcha: páginas, enlaces internos, cabeceras de seguridad,
 * avisos de afiliado, etiqueta de los enlaces a Amazon y lo que lee Google de
 * cada página (título, resumen, dirección y mapa del sitio). No visita Amazon.
 */
import { AMAZON_COUPONS_PATH, amazonPages, amazonPageUrl } from "@/data/amazon-pages";
import { associateTag, isValidAsin } from "@/lib/amazon";

const base = process.argv[2];
if (!base || !URL.canParse(base)) {
  console.error("Uso: npm run check:site -- https://dominio");
  process.exit(2);
}
const origin = new URL(base).origin;
const tag = associateTag();
const problems: string[] = [];
const PAGES = ["/", "/chollos", "/favoritos", "/guardados", "/lista", "/sobre-nosotros", "/transparencia", "/aviso-legal", "/privacidad"];
const HEADERS = ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"];
const unescape = (s: string) => s.replaceAll("&amp;", "&");
const get = (path: string) => fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15_000) });

const pending = [...PAGES];
const seen = new Set(pending);
const amazonLinks = new Set<string>();
const fixedPages = new Set([...amazonPages.map((p) => p.path), AMAZON_COUPONS_PATH].map((path) => amazonPageUrl(path)));
/** Páginas que Google puede enseñar. */
const indexable = new Set<string>();
const usedBy = { título: new Map<string, string>(), resumen: new Map<string, string>() };

/** Lo que Google lee de una página. Las que llevan noindex no cuentan. */
function checkSearchData(path: string, html: string) {
  const meta = (name: string) => html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1];
  if (meta("robots")?.includes("noindex")) return;
  indexable.add(path);
  const texts = { título: html.match(/<title>([^<]*)<\/title>/)?.[1], resumen: meta("description") };
  for (const key of ["título", "resumen"] as const) {
    const text = texts[key];
    if (!text) problems.push(`${path}: falta el ${key} para buscadores`);
    else if (usedBy[key].has(text)) problems.push(`${path}: mismo ${key} que ${usedBy[key].get(text)}`);
    else usedBy[key].set(text, path);
  }
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (!canonical || new URL(canonical).pathname !== path) problems.push(`${path}: dirección canónica ${canonical ?? "sin definir"}`);
  const headings = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (headings !== 1) problems.push(`${path}: tiene ${headings} encabezados principales`);
}

while (pending.length) {
  const path = pending.shift()!;
  const res = await get(path);
  if (res.status !== 200) {
    problems.push(`${path}: responde ${res.status}`);
    continue;
  }
  if (!res.headers.get("content-type")?.startsWith("text/html")) continue;
  for (const h of HEADERS) if (!res.headers.has(h)) problems.push(`${path}: falta la cabecera ${h}`);

  const html = await res.text();
  if (tag && !html.includes("En calidad de Afiliado de Amazon, obtengo ingresos")) problems.push(`${path}: falta la declaración de afiliado`);
  if (!html.includes("Amazon no lo patrocina ni lo respalda")) problems.push(`${path}: falta el aviso de independencia`);
  if (/lorem ipsum|datos de prueba|example\.com|tudominio/i.test(html)) problems.push(`${path}: contiene texto de prueba`);

  checkSearchData(path, html);

  let toAmazon = false;
  for (const [anchor, raw] of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)) {
    const url = new URL(unescape(raw), origin + path);
    if (url.origin === origin) {
      if (!seen.has(url.pathname)) {
        seen.add(url.pathname);
        pending.push(url.pathname);
      }
    } else if (/(^|\.)amazon\./.test(url.hostname)) {
      amazonLinks.add(url.href);
      toAmazon = true;
      if (url.hostname !== "www.amazon.es" || !(isValidAsin(url.pathname.split("/")[2]) || fixedPages.has(url.href))) problems.push(`${path}: enlace de Amazon inesperado: ${url.href}`);
      if (url.searchParams.get("tag") !== tag) problems.push(`${path}: enlace sin la etiqueta propia: ${url.href}`);
      if (tag && !/rel="[^"]*sponsored/.test(anchor)) problems.push(`${path}: enlace sin marcar como patrocinado: ${url.href}`);
    }
  }
  // La declaración del pie no basta: la etiqueta «Enlace de afiliado» tiene que verse también junto a los productos.
  if (tag && toAmazon && !/<p data-aviso-afiliado[^>]*>Enlace de afiliado</.test(html)) problems.push(`${path}: enlaza a Amazon sin la etiqueta «Enlace de afiliado»`);
}

const missing = await get("/esta-pagina-no-existe");
if (missing.status !== 404) problems.push(`Una página inexistente responde ${missing.status} en lugar de 404`);
for (const path of ["/robots.txt", "/sitemap.xml", "/chollos/rss.xml"]) {
  const res = await get(path);
  if (res.status !== 200) problems.push(`${path}: responde ${res.status}`);
}
const listed = new Set([...(await (await get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname));
for (const path of listed) if (!indexable.has(path)) problems.push(`${path}: está en el mapa del sitio, pero no se puede indexar o ninguna página enlaza a ella`);
for (const path of indexable) if (!listed.has(path)) problems.push(`${path}: Google puede enseñarla, pero falta en el mapa del sitio`);
if (amazonLinks.size === 0) problems.push("No se ha encontrado ningún enlace a Amazon");

console.log(`${seen.size} páginas (${indexable.size} para Google) y ${amazonLinks.size} enlaces de Amazon distintos revisados en ${origin}`);
if (problems.length) {
  console.error([...new Set(problems)].map((p) => `- ${p}`).join("\n"));
  process.exitCode = 1;
} else console.log("Sin problemas.");

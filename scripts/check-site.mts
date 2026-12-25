/**
 * npm run check:site -- https://chollista-vercel.vercel.app
 *
 * Revisa una web en marcha: páginas, enlaces internos, cabeceras de seguridad,
 * avisos de afiliado y etiqueta de los enlaces a Amazon. No visita Amazon.
 */
import { associateTag, isValidAsin } from "@/lib/amazon";

const base = process.argv[2];
if (!base || !URL.canParse(base)) {
  console.error("Uso: npm run check:site -- https://dominio");
  process.exit(2);
}
const origin = new URL(base).origin;
const tag = associateTag();
const problems: string[] = [];
const PAGES = ["/", "/chollos", "/favoritos", "/guardados", "/pedidos", "/sobre-nosotros", "/transparencia", "/aviso-legal", "/privacidad"];
const HEADERS = ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"];
const unescape = (s: string) => s.replaceAll("&amp;", "&");
const get = (path: string) => fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15_000) });

const pending = [...PAGES];
const seen = new Set(pending);
const amazonLinks = new Set<string>();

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

  for (const [anchor, raw] of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)) {
    const url = new URL(unescape(raw), origin + path);
    if (url.origin === origin) {
      if (!seen.has(url.pathname)) {
        seen.add(url.pathname);
        pending.push(url.pathname);
      }
    } else if (/(^|\.)amazon\./.test(url.hostname)) {
      amazonLinks.add(url.href);
      if (url.hostname !== "www.amazon.es" || !isValidAsin(url.pathname.split("/")[2])) problems.push(`${path}: enlace de Amazon inesperado: ${url.href}`);
      if (url.searchParams.get("tag") !== tag) problems.push(`${path}: enlace sin la etiqueta propia: ${url.href}`);
      if (tag && !/rel="[^"]*sponsored/.test(anchor)) problems.push(`${path}: enlace sin marcar como patrocinado: ${url.href}`);
    }
  }
}

const missing = await get("/esta-pagina-no-existe");
if (missing.status !== 404) problems.push(`Una página inexistente responde ${missing.status} en lugar de 404`);
for (const path of ["/robots.txt", "/sitemap.xml", "/chollos/rss.xml"]) {
  const res = await get(path);
  if (res.status !== 200) problems.push(`${path}: responde ${res.status}`);
}
if (amazonLinks.size === 0) problems.push("No se ha encontrado ningún enlace a Amazon");

console.log(`${seen.size} páginas y ${amazonLinks.size} enlaces de Amazon distintos revisados en ${origin}`);
if (problems.length) {
  console.error([...new Set(problems)].map((p) => `- ${p}`).join("\n"));
  process.exitCode = 1;
} else console.log("Sin problemas.");

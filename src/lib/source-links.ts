import { guidePath, guides, type GuideSource } from "@/data/guides";
import { allProfiles } from "@/data/product-profiles";
import { productNotes } from "@/data/product-notes";
import { toolPath, tools } from "@/data/tools";

/** Una dirección citada y todos los sitios donde se cita. */
export interface CitedSource {
  url: string;
  citedIn: string[];
}

/** Las fuentes de las guías y de los datos del fabricante, cada dirección una vez. */
export function citedSources(): CitedSource[] {
  const byUrl = new Map<string, string[]>();
  const add = (where: string, sources: GuideSource[]) => {
    for (const s of sources) byUrl.set(s.url, [...(byUrl.get(s.url) ?? []), `${where}: «${s.title}» (${s.publisher})`]);
  };
  for (const g of guides) add(`Guía ${guidePath(g)}`, g.sources);
  for (const t of tools) add(`Herramienta ${toolPath(t)}`, t.sources);
  for (const p of allProfiles) add(`Datos de ${p.model} (${p.asin})`, p.sources);
  for (const [asin, n] of Object.entries(productNotes)) add(`Descripción de ${n.name ?? n.from} (${asin})`, n.sources ?? []);
  return [...byUrl].map(([url, citedIn]) => ({ url, citedIn }));
}

export type LinkState = { state: "ok" } | { state: "gone" | "unknown"; reason: string };

/** Portada de una web, también la de un idioma: «/», «/es/», «/es-es». */
const isHome = (url: string) => /^\/([a-z]{2}([-_][a-z]{2})?\/?)?$/i.test(new URL(url).pathname);

/**
 * Si la página sigue existiendo. Muchas webs rechazan a los programas o fallan un rato: eso no
 * demuestra que falte, así que solo es «gone» lo que la propia web da por desaparecido mientras
 * su portada sí se abre.
 */
export async function checkLink(url: string, get: typeof fetch = fetch): Promise<LinkState> {
  const open = (address: string) => get(address, { headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)", accept: "text/html,application/pdf,*/*" }, signal: AbortSignal.timeout(20_000) });
  try {
    const res = await open(url);
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) {
      // Alguna web contesta «no existe» a todo lo que pide un programa, también a su portada.
      const home = await open(new URL("/", url).href);
      await home.body?.cancel();
      return home.ok ? { state: "gone", reason: `responde ${res.status}` } : { state: "unknown", reason: `la web rechaza la revisión: responde ${res.status}, y ${home.status} en su portada` };
    }
    if (!res.ok) return { state: "unknown", reason: `responde ${res.status}` };
    if (res.url && isHome(res.url) && !isHome(url)) return { state: "gone", reason: "lleva a la portada de la web" };
    return { state: "ok" };
  } catch (e) {
    const code = e instanceof Error && e.cause && typeof e.cause === "object" && "code" in e.cause ? e.cause.code : null;
    if (code === "ENOTFOUND") return { state: "gone", reason: "su dominio no existe" };
    return { state: "unknown", reason: e instanceof Error && e.name === "TimeoutError" ? "no contesta a tiempo" : "no se ha podido abrir" };
  }
}

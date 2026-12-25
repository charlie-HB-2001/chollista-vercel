/** Avisa a los buscadores que usan IndexNow (Bing, Yandex y otros; Google no) de las páginas nuevas o cambiadas. */

/** Es pública: el buscador la lee en /<clave>.txt para saber que el aviso es de esta web. */
export const INDEXNOW_KEY = "66c25ce8d4d9fb7993657b41df097ab6";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const LIMIT = 10_000;

/** Direcciones de un mapa del sitio con fecha desde `since` (AAAA-MM-DD). Sin `since`, todas. */
export function urlsToNotify(sitemap: string, since?: string): string[] {
  return [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, entry]) => {
    const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1].replaceAll("&amp;", "&");
    const modified = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    return url && (!since || (modified && modified.slice(0, 10) >= since)) ? [url] : [];
  });
}

/** Lee el mapa del sitio de `web` y manda el aviso. Devuelve cuántas páginas lleva; 0 si no había ninguna que avisar. */
export async function notifySearchEngines(web: string, since?: string, request: typeof fetch = fetch): Promise<number> {
  const { origin, host } = new URL(web);
  const read = async (path: string) => {
    const res = await request(origin + path, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`${path} responde ${res.status}`);
    return res.text();
  };
  const urlList = urlsToNotify(await read("/sitemap.xml"), since)
    .filter((url) => new URL(url).host === host)
    .slice(0, LIMIT);
  if (urlList.length === 0) return 0;
  if ((await read(`/${INDEXNOW_KEY}.txt`)).trim() !== INDEXNOW_KEY) throw new Error("La clave publicada en la web no es la de este código");

  const res = await request(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, urlList }),
    signal: AbortSignal.timeout(15_000),
  });
  // 202: recibido; la clave se comprueba después.
  if (!res.ok) throw new Error(`IndexNow responde ${res.status}`);
  return urlList.length;
}

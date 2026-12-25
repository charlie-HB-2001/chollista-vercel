/**
 * Precios de Amazon para la web, sin que ninguna página espere a Amazon.
 *
 * Las páginas leen la última respuesta guardada. Si falta algún producto o hay precios
 * de hace más de una hora, se piden unos cuantos por detrás y salen al renovarse la página.
 *
 * Normas de Amazon (Creators API):
 * - Una petición por segundo, de 10 productos como máximo, y 8640 peticiones al día.
 *   https://affiliate-program.amazon.com/creatorsapi/docs/en-us/concepts/api-rates
 * - Los precios se guardan 24 horas como máximo, y por eso viven en una caché que caduca
 *   y nunca en la base de datos ni en prices.json.
 *   https://affiliate-program.amazon.co.uk/help/operating/license
 *
 * Sin credenciales no se hace ninguna petición ni se lee nada.
 */
import { cacheLife } from "next/cache";
import { getCache, waitUntil } from "@vercel/functions";
import { amazonCredentials, BATCH, fetchAmazonBatch, type AmazonCredentials, type AmazonItems } from "./amazon-api";
import type { PublicProduct } from "./types";
import { titleMatches } from "./verification";

const HOUR = 3_600_000;
/** Peticiones seguidas en cada tanda. A una por segundo son unos 10 segundos por detrás. */
const REQUESTS_PER_ROUND = 8;
const REQUEST_GAP = 1100;
/** Antigüedad a partir de la cual se vuelve a preguntar por un precio. */
const REFRESH_AFTER = HOUR;
/**
 * Un precio se deja de usar a las 12 horas, y una página guardada vive otras 12 como máximo:
 * así, ninguna enseña uno de más de 24.
 */
const USABLE_FOR = 12 * HOUR;
const PAGE_EXPIRES = 12 * 3600;
/** Tras un fallo se deja descansar a Amazon. */
const RETRY_AFTER = 10 * 60_000;

const SNAPSHOT = "chollista-precios-amazon";
const LOCK = "chollista-precios-amazon-en-curso";

interface Snapshot {
  items: AmazonItems;
  /** Tras un fallo, hora a partir de la que se puede volver a preguntar. */
  retryAt: number;
}

export type ListedProduct = Pick<PublicProduct, "id" | "asin" | "brand">;

const age = (checkedAt: string, now: number) => now - Date.parse(checkedAt);

/** Si la caché falla, la web sigue sin precios: nunca es motivo para que una página no salga. */
async function readSnapshot(now: number): Promise<Snapshot> {
  const saved = (await getCache().get(SNAPSHOT).catch(() => null)) as Snapshot | null | undefined;
  const items = Object.entries(saved?.items ?? {}).filter(([, i]) => age(i.checkedAt, now) < USABLE_FOR);
  return { items: Object.fromEntries(items), retryAt: saved?.retryAt ?? 0 };
}

/** Productos por los que toca preguntar: primero los que no tienen respuesta y después los más antiguos. */
export function pendingAsins(products: ListedProduct[], items: AmazonItems, now: number): string[] {
  const checked = (asin: string) => (items[asin] ? Date.parse(items[asin].checkedAt) : 0);
  return [...new Set(products.flatMap((p) => p.asin ?? []))].filter((asin) => now - checked(asin) >= REFRESH_AFTER).sort((a, b) => checked(a) - checked(b));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** El límite de Amazon es para toda la web: en este servidor y, con la marca de la caché, casi siempre en los demás. */
let running = false;
async function refreshPrices(products: ListedProduct[], cred: AmazonCredentials): Promise<void> {
  if (running) return;
  running = true;
  try {
    if (!(await getCache().get(LOCK))) await askRound(products, cred);
  } finally {
    running = false;
  }
}

/** Una tanda. Guarda lo conseguido aunque falle a medias; lo que quede lo pide la siguiente. */
async function askRound(products: ListedProduct[], cred: AmazonCredentials): Promise<void> {
  const cache = getCache();
  await cache.set(LOCK, true, { ttl: 60 });
  try {
    const { items } = await readSnapshot(Date.now());
    const pending = pendingAsins(products, items, Date.now()).slice(0, REQUESTS_PER_ROUND * BATCH);
    let retryAt = 0;
    try {
      for (let i = 0; i < pending.length; i += BATCH) {
        if (i > 0) await wait(REQUEST_GAP);
        Object.assign(items, await fetchAmazonBatch(pending.slice(i, i + BATCH), cred));
      }
    } catch (e) {
      console.error(`[amazon] No se han podido consultar los precios: ${e instanceof Error ? e.message : "error desconocido"}`);
      retryAt = Date.now() + RETRY_AFTER;
    }
    const asked = new Set(pending);
    for (const p of products) {
      const item = p.asin && asked.has(p.asin) ? items[p.asin] : undefined;
      if (item && titleMatches(p, item.title) === false) console.warn(`[amazon] Revisar enlace de ${p.id}: la ficha se titula «${item.title}»`);
    }
    await cache.set(SNAPSHOT, { items, retryAt } satisfies Snapshot, { ttl: USABLE_FOR / 1000 });
  } finally {
    await cache.delete(LOCK);
  }
}

async function savedItems(products: ListedProduct[]): Promise<AmazonItems> {
  "use cache";
  const now = Date.now();
  const cred = amazonCredentials();
  const { items, retryAt } = await readSnapshot(now);
  const pending = pendingAsins(products, items, now).length > 0;
  // Al compilar no se pregunta: cada publicación gastaría peticiones y tardaría más.
  if (cred && pending && now >= retryAt && process.env.NEXT_PHASE !== "phase-production-build") {
    waitUntil(refreshPrices(products, cred).catch((e) => console.error(`[amazon] No se han podido guardar los precios: ${e instanceof Error ? e.message : "error desconocido"}`)));
  }
  // Mientras falte algo, la página se renueva pronto para enseñar lo que vaya llegando.
  cacheLife({ stale: 300, revalidate: !pending ? 3600 : now < retryAt ? 600 : 60, expire: PAGE_EXPIRES });
  return items;
}

/** Respuestas guardadas de Amazon, por ASIN. Solo le llega lo que usa la consulta: corregir un texto no la repite. */
export async function getAmazonItems(products: PublicProduct[]): Promise<AmazonItems> {
  return amazonCredentials() ? savedItems(products.map(({ id, asin, brand }) => ({ id, asin, brand }))) : {};
}

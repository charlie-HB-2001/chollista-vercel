import { productSlug, guessCategory, productName } from "./group-rules";
import type { ClaimedPost, Queue } from "./queue";
import { reviewPost } from "./review";
import { expandShortLinks, linkedProducts } from "./short-links";
import { linkedAsins, saysEnded } from "./suggest";

const BATCH = 10;
const describe = (e: unknown) => (e instanceof Error ? e.message : "error desconocido");

/** El canal exige revisión: el mensaje espera a una persona. */
async function review(queue: Queue, post: ClaimedPost): Promise<void> {
  // Solo para decidir: el mensaje guardado conserva los enlaces tal como llegaron.
  const links = await expandShortLinks(post.links);
  const asins = linkedAsins(links);
  const products = asins.length ? await queue.products(asins) : [];
  const { asin, reasons } = reviewPost({ ...post, links }, { status: "active", autoPublish: post.autoPublish }, products, () => undefined, Date.now());
  await queue.sendToReview(post, asin, reasons);
}

/**
 * Publica el producto en Favoritos si pasa los filtros. Lo que no da nada que publicar se
 * descarta, y solo queda en la cola lo que una persona podría completar si quiere.
 * Pasar a Chollos no se decide aquí: lo hace la web cuando Amazon confirma una rebaja.
 */
async function analyse(queue: Queue, post: ClaimedPost): Promise<boolean> {
  if (!post.autoPublish) {
    await review(queue, post);
    return false;
  }
  if (post.links.length === 0) return queue.skip(post, ["sin_enlace"]).then(() => false);
  if (saysEnded(post.text)) return queue.skip(post, ["oferta_terminada"]).then(() => false);

  const found = await linkedProducts(post.links);
  const asins = [...new Set(found.map((f) => f.asin))];
  if (asins.length !== 1) return queue.sendToReview(post, null, [asins.length ? "varios_productos" : "enlace_no_reconocido"]).then(() => false);
  // El texto de un mensaje reenviado puede ser de otra persona: no se usa.
  const named = productName(found.map((f) => f.sourceUrl), post.forwarded ? "" : post.text);
  if (!named.ok) return queue.skip(post, ["tema_excluido"]).then(() => false);

  const [asin] = asins;
  const outcome = await queue.publishChannelProduct(post, { asin, name: named.name, slug: productSlug(named.name, asin), categoryId: named.name ? guessCategory(named.name) : "otros" });
  if (outcome === "blocked") await queue.skip(post, ["producto_no_activo"]);
  if (outcome === "needs_name") await queue.sendToReview(post, asin, ["producto_sin_nombre"]);
  if (outcome === "limit") await queue.sendToReview(post, asin, ["limite_diario"]);
  if (outcome === "manual") await review(queue, post);
  return outcome === "published";
}

/** Analiza lo pendiente, incluido lo que se quedó a medias en un aviso anterior. Devuelve true si ha publicado algo. */
export async function processPending(queue: Queue): Promise<boolean> {
  let published = false;
  for (const post of await queue.claim(BATCH)) {
    try {
      if (await analyse(queue, post)) published = true;
    } catch (e) {
      await queue.retry(post, describe(e));
    }
  }
  return published;
}

import type { ClaimedPost, Queue } from "./queue";
import { reviewPost } from "./review";
import { expandShortLinks } from "./short-links";
import { linkedAsins } from "./suggest";

const BATCH = 10;
const describe = (e: unknown) => (e instanceof Error ? e.message : "error desconocido");

async function analyse(queue: Queue, post: ClaimedPost): Promise<void> {
  // Solo para decidir: el mensaje guardado conserva los enlaces tal como llegaron.
  const links = await expandShortLinks(post.links);
  const asins = linkedAsins(links);
  const products = asins.length ? await queue.products(asins) : [];
  // La cola solo entrega mensajes de canales activos. Sin precio de Amazon, siempre a revisión.
  const { asin, reasons } = reviewPost({ ...post, links }, { status: "active", autoPublish: post.autoPublish }, products, () => undefined, Date.now());
  await queue.sendToReview(post, asin, reasons);
}

/**
 * Analiza lo pendiente y lo deja en la cola de revisión. **Nunca publica.**
 * Incluye los mensajes que se quedaron a medias en un aviso anterior.
 */
export async function processPending(queue: Queue): Promise<void> {
  for (const post of await queue.claim(BATCH)) {
    try {
      await analyse(queue, post);
    } catch (e) {
      await queue.retry(post, describe(e));
    }
  }
}

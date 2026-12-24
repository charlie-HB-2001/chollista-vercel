import { parseAmazonUrl } from "../catalog/validators";
import type { ClaimedPost, Queue } from "./queue";
import { reviewPost } from "./review";

const BATCH = 10;
const describe = (e: unknown) => (e instanceof Error ? e.message : "error desconocido");

async function analyse(queue: Queue, post: ClaimedPost): Promise<void> {
  const asins = [...new Set(post.links.map(parseAmazonUrl).flatMap((r) => (r.ok && r.value.asin ? [r.value.asin] : [])))];
  const products = asins.length ? await queue.products(asins) : [];
  // La cola solo entrega mensajes de canales activos. Sin precio de Amazon, siempre a revisión.
  const { asin, reasons } = reviewPost(post, { status: "active", autoPublish: post.autoPublish }, products, () => undefined, Date.now());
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

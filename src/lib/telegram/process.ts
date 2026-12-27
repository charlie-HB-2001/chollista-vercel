import { isUnbranded } from "../dropshipping";
import { readLink } from "./amazon-link";
import { wantedProducts, type GroupProduct } from "./group";
import { productSlug, guessCategory, productName } from "./group-rules";
import { textByLink, visibleSpans } from "./link-text";
import { noted, productReply, summaryReply, type Reply } from "./replies";
import type { ClaimedPost, Queue } from "./queue";
import { reviewPost } from "./review";
import { expandShortLinks, isAmazonHost, isShortLink } from "./short-links";
import { linkedAsins, saysEnded } from "./suggest";

const BATCH = 10;
/** Fichas que se enseñan en una respuesta: con más, no cabría en un mensaje de Telegram. */
const MAX_SHOWN = 10;
const describe = (e: unknown) => (e instanceof Error ? e.message : "error desconocido");

export interface ProcessDeps {
  reply: Reply;
  /** Hay un producto nuevo: la web tiene que enseñarlo antes de enviar su enlace. */
  onPublished(): void;
}

/** El canal exige revisión: el mensaje espera a una persona. */
async function review(queue: Queue, post: ClaimedPost): Promise<void> {
  // Solo para decidir: el mensaje guardado conserva los enlaces tal como llegaron.
  const links = await expandShortLinks(post.links);
  const asins = linkedAsins(links);
  const products = asins.length ? await queue.products(asins) : [];
  const { asin, reasons } = reviewPost({ ...post, links }, { status: "active", autoPublish: post.autoPublish }, products, () => undefined, Date.now());
  await queue.sendToReview(post, asin, reasons);
}

const toPublish = (asin: string, name: string | null): GroupProduct => ({ asin, name, slug: productSlug(name, asin), categoryId: name ? guessCategory(name) : "otros" });

/** Publica los productos de un mensaje y contesta una sola vez. Lo que falte por completar deja el mensaje en la cola. */
async function analyseSeveral(queue: Queue, post: ClaimedPost, found: { link: string; asin: string; sourceUrl: string }[], deps: ProcessDeps): Promise<void> {
  const spans = visibleSpans(post.text, found.map((f) => f.link));
  // Si no se sabe qué texto acompaña a cada enlace, el nombre solo puede salir de su dirección, y un tema excluido descarta el mensaje entero.
  if (!spans && !productName([], post.text).ok) return queue.skip(post, ["tema_excluido"]);
  const texts = spans && textByLink(post.text, spans);
  const wanted = wantedProducts(found.map((f, i) => ({ ...f, text: texts?.[i] ?? "" })), post.text);
  const allowed = wanted.filter((w) => !w.topic);
  if (allowed.length === 0) return queue.skip(post, ["tema_excluido"]);
  const branded = allowed.filter((w) => !w.name || !isUnbranded(w.name));
  if (branded.length === 0) return queue.skip(post, ["producto_sin_marca"]);

  const { outcome, items, replyTo } = await queue.publishChannelProducts(post, branded.map((w) => toPublish(w.asin, w.name)));
  if (outcome === "outdated") return;
  if (outcome === "manual") return review(queue, post);
  const pages = (wantedOutcome: "published" | "existing") => items.filter((i) => i.outcome === wantedOutcome).map((i) => ({ name: i.name!, slug: i.slug! }));
  const added = pages("published");
  const existing = pages("existing");
  if (added.length) deps.onPublished();

  const unnamed = items.filter((i) => i.outcome === "needs_name").map((i) => i.asin);
  const limited = items.filter((i) => i.outcome === "limit").map((i) => i.asin);
  const pending = [...unnamed, ...limited];
  const reasons = [...(unnamed.length ? ["producto_sin_nombre"] : []), ...(limited.length ? ["limite_diario"] : [])];
  if (pending.length) await queue.sendToReview(post, pending.length === 1 ? pending[0] : null, reasons);
  else if (added.length + existing.length === 0) await queue.skip(post, ["producto_no_activo"]);

  // En un canal lo leen todos: no se explica lo que no se ha añadido, solo se dice qué falta por añadir.
  if (replyTo && added.length + existing.length + unnamed.length > 0) await deps.reply(replyTo, summaryReply({ added: added.slice(0, MAX_SHOWN), existing: existing.slice(0, Math.max(0, MAX_SHOWN - added.length)), unnamed, problems: [] }), { noPreview: true });
}

/**
 * Publica el producto en Favoritos si pasa los filtros. Lo que no da nada que publicar se
 * descarta, y solo queda en la cola lo que una persona podría completar si quiere.
 * Pasar a Chollos no se decide aquí: lo hace la web cuando Amazon confirma una rebaja.
 */
async function analyse(queue: Queue, post: ClaimedPost, deps: ProcessDeps): Promise<void> {
  if (!post.autoPublish) return review(queue, post);
  if (!post.links.some((l) => isAmazonHost(l) || isShortLink(l))) return queue.skip(post, ["sin_enlace"]);
  if (saysEnded(post.text)) return queue.skip(post, ["oferta_terminada"]);

  const read = await Promise.all(post.links.filter((l) => isAmazonHost(l) || isShortLink(l)).map(async (link) => ({ link, ...(await readLink(link)) })));
  const found = read.filter((r) => r.ok);
  const asins = [...new Set(found.map((f) => f.asin))];
  if (asins.length === 0) return queue.sendToReview(post, null, ["enlace_no_reconocido"]);
  if (asins.length > 1) return analyseSeveral(queue, post, found, deps);
  const named = productName(found.map((f) => f.sourceUrl), post.text);
  if (!named.ok) return queue.skip(post, ["tema_excluido"]);
  if (named.name && isUnbranded(named.name)) return queue.skip(post, ["producto_sin_marca"]);

  const [asin] = asins;
  const { outcome, slug, name, replyTo } = await queue.publishChannelProduct(post, toPublish(asin, named.name));
  if (outcome === "blocked") await queue.skip(post, ["producto_no_activo"]);
  if (outcome === "needs_name") await queue.sendToReview(post, asin, ["producto_sin_nombre"]);
  if (outcome === "limit") await queue.sendToReview(post, asin, ["limite_diario"]);
  if (outcome === "manual") await review(queue, post);
  if (outcome === "published") deps.onPublished();
  if (!replyTo) return;
  if (outcome === "published" || outcome === "existing") await deps.reply(replyTo, productReply(outcome === "published", name!, slug!));
  if (outcome === "needs_name") await deps.reply(replyTo, noted(asin));
}

/** Analiza lo pendiente, incluido lo que se quedó a medias en un aviso anterior. */
export async function processPending(queue: Queue, deps: ProcessDeps): Promise<void> {
  for (const post of await queue.claim(BATCH)) {
    try {
      await analyse(queue, post, deps);
    } catch (e) {
      await queue.retry(post, describe(e));
    }
  }
}

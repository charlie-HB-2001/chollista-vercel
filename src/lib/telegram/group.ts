/**
 * Mensajes de un grupo: si alguien envía un enlace de Amazon, el producto se publica y
 * el bot contesta con su ficha en Chollista. No pasa por revisión: ver docs/GRUPO.md.
 *
 * No se guarda quién escribe ni qué dice. Lo que no lleva un enlace de Amazon se descarta sin mirar.
 */
import { checkName, guessCategory, productName, productSlug } from "./group-rules";
import { askedProduct, askName, badName, productReply, type Reply } from "./replies";
import { isAmazonHost, isShortLink, linkedProducts, looksLikeAmazon } from "./short-links";
import type { GroupMessage } from "./update";

export type GroupOutcome = "published" | "existing" | "needs_name" | "blocked" | "limit" | "duplicate" | "unauthorized";
export interface GroupProduct {
  asin: string;
  /** null si no se conoce un nombre que se pueda publicar. */
  name: string | null;
  slug: string | null;
  categoryId: string;
}

export interface GroupDeps {
  active(chatId: number): Promise<boolean>;
  publish(m: GroupMessage, p: GroupProduct): Promise<{ outcome: GroupOutcome; slug: string | null; name: string | null }>;
  reply: Reply;
  /** Hay un producto nuevo: la web tiene que enseñarlo antes de enviar su enlace. */
  onPublished(): void;
}

const TEXT = {
  topic: "Ese tipo de producto no se publica en Chollista.",
  blocked: "Ese producto no está disponible en Chollista.",
  limit: "Hoy ya hemos añadido muchos productos. Prueba mañana.",
  unknown: "No reconozco ese enlace. Envía el de la ficha de un producto de Amazon España (amazon.es).",
  several: "Envía los productos de uno en uno, cada enlace en su mensaje.",
};

/** bit.ly sirve para cualquier web: solo interesa si acaba en Amazon. */
const isGenericShort = (link: string) => new URL(link).hostname === "bit.ly";

export async function handleGroupMessage(m: GroupMessage, deps: GroupDeps): Promise<void> {
  const links = m.links.filter((l) => isAmazonHost(l) || isShortLink(l));
  const askedFor = links.length === 0 && m.replyToBot ? askedProduct(m.replyToBot) : null;
  const lookalike = links.length === 0 && !askedFor && m.links.some(looksLikeAmazon);
  if (links.length === 0 && !askedFor && !lookalike) return;
  if (!(await deps.active(m.chatId))) return;
  if (lookalike) return deps.reply(m, TEXT.unknown);

  let asin: string;
  let name: string | null;
  if (askedFor) {
    asin = askedFor;
    const check = checkName(m.text);
    if (!check.ok && check.reason === "topic") return deps.reply(m, TEXT.topic);
    name = check.ok ? check.name : null;
  } else {
    const found = await linkedProducts(links);
    if (found.length === 0) {
      if (!links.every((l) => isShortLink(l) && isGenericShort(l))) await deps.reply(m, TEXT.unknown);
      return;
    }
    if (new Set(found.map((f) => f.asin)).size > 1) return deps.reply(m, TEXT.several);
    asin = found[0].asin;
    const named = productName(found.map((f) => f.sourceUrl), m.text, m.forwarded);
    if (!named.ok) return deps.reply(m, TEXT.topic);
    name = named.name;
  }

  const result = await deps.publish(m, { asin, name, slug: productSlug(name, asin), categoryId: name ? guessCategory(name) : "otros" });

  switch (result.outcome) {
    case "published":
    case "existing":
      if (result.outcome === "published") deps.onPublished();
      return deps.reply(m, productReply(result.outcome === "published", result.name!, result.slug!));
    case "needs_name":
      return deps.reply(m, askedFor ? badName(asin) : askName(asin), true);
    case "blocked":
      return deps.reply(m, TEXT.blocked);
    case "limit":
      return deps.reply(m, TEXT.limit);
  }
}

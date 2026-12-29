/**
 * Mensajes de un grupo: si alguien envía enlaces de Amazon, o de otra tienda con la que trabajamos, los
 * productos se publican y el bot contesta con sus fichas en Chollista. No pasa por revisión: ver docs/GRUPO.md.
 *
 * No se guarda quién escribe ni qué dice. Lo que no lleva un enlace de esas tiendas se descarta.
 */
import { isUnbranded } from "../dropshipping";
import { readLink } from "./amazon-link";
import { checkAnswer, guessCategory, offerName, productName, productSlug } from "./group-rules";
import { answerLines, askedProducts, noted, productReply, summaryReply, type Reply, type Summary } from "./replies";
import { isAmazonHost, isShortLink, looksLikeAmazon } from "./short-links";
import type { Offer, OfferProblem, OfferResult } from "./store-link";
import type { GroupMessage } from "./update";

export type GroupOutcome = "published" | "existing" | "needs_name" | "blocked" | "duplicate" | "unauthorized";
export interface GroupProduct {
  asin: string;
  /** null si no se conoce un nombre que se pueda publicar. */
  name: string | null;
  slug: string | null;
  categoryId: string;
}

/** Producto de una tienda que no es Amazon. Sin nombre no se llega a publicar. */
export interface GroupOffer extends Pick<Offer, "store" | "url" | "affiliateUrl"> {
  name: string;
  slug: string;
  categoryId: string;
}
interface Published {
  outcome: GroupOutcome;
  slug: string | null;
  name: string | null;
}

export interface GroupDeps {
  active(chatId: number): Promise<boolean>;
  publish(m: GroupMessage, p: GroupProduct): Promise<Published>;
  /** Otras tiendas. Si falta, solo se atiende a Amazon. */
  offers?: {
    /** null si el enlace no es de una tienda con la que trabajamos. */
    read(link: string): Promise<OfferResult | null>;
    publish(m: GroupMessage, p: GroupOffer): Promise<Published>;
  };
  reply: Reply;
  /** Enlaces que parecen de Amazon y el bot no ha entendido, para saber si hay que enseñarle un acortador nuevo. */
  onUnknown(links: string[], groupId: number): Promise<void>;
  /** Hay un producto nuevo: la web tiene que enseñarlo antes de enviar su enlace. */
  onPublished(): void;
}

/** Productos de un mismo mensaje. El resto se tiene que enviar en otro. */
export const MAX_PRODUCTS = 10;

const TEXT = {
  topic: "Ese tipo de producto no lo publicamos en Chollista.",
  unbranded: "Ese producto figura en Amazon sin marca, y esos no los publicamos: muchos son reventas de artículos más baratos en otras tiendas. Si encuentras uno parecido de una marca, envíalo.",
  blocked: "Ese producto no lo puedo añadir. Si crees que es un error, díselo a quien administra el grupo.",
  unknown: "No reconozco ese enlace. Abre el producto en amazon.es, copia su enlace y envíalo aquí.",
  country: "Ese enlace es de Amazon de otro país. Busca el producto en amazon.es y envía su enlace.",
  notProduct: "Ese enlace no lleva a un producto, sino a otra página de Amazon. Abre el producto que quieras y envía su enlace.",
  noAnswer: "Ese enlace corto no funciona ahora mismo. Prueba más tarde o envía el enlace largo, el que sale al abrir el producto en amazon.es.",
  storeUnknown: "No trabajamos con la tienda de ese enlace, así que no puedo añadir el producto.",
  storeNotProduct: "Ese enlace no lleva a un producto. Abre el producto que quieras y envía su enlace.",
  storeNoAffiliate: "AliExpress no deja enlazar ese producto con su programa de afiliados, así que no lo puedo añadir.",
  storeNoAnswer: "La tienda de ese enlace no responde ahora mismo. Prueba más tarde.",
  storeNoName: "Ese enlace no dice qué producto es, así que no lo he añadido. Si lo envías con su nombre al lado, lo añado.",
};

/** Las mismas explicaciones, en una línea de una lista. */
const SHORT = {
  topic: "no publicamos ese tipo de producto",
  unbranded: "figura sin marca, y esos no los publicamos",
  blocked: "no lo puedo añadir",
  unknown: "no reconozco el enlace",
  country: "es de Amazon de otro país",
  notProduct: "no lleva a un producto",
  noAnswer: "el enlace corto no funciona ahora; prueba más tarde",
  storeUnknown: "no trabajamos con esa tienda",
  storeNotProduct: "no lleva a un producto",
  storeNoAffiliate: "AliExpress no deja enlazarlo con su programa de afiliados",
  storeNoAnswer: "la tienda no responde ahora; prueba más tarde",
  storeNoName: "no dice qué producto es",
} satisfies Record<keyof typeof TEXT, string> & Record<OfferProblem, string>;
type Problem = keyof typeof SHORT;

export interface Wanted {
  asin: string;
  name: string | null;
  topic: boolean;
}

/** Une los enlaces que llevan al mismo producto y busca su nombre. */
export function wantedProducts(found: { asin: string; sourceUrl: string; text: string }[], whole: string): Wanted[] {
  const asins = [...new Set(found.map((f) => f.asin))];
  return asins.map((asin) => {
    const own = found.filter((f) => f.asin === asin);
    // Con un solo producto, todo el mensaje habla de él.
    const named = productName(own.map((f) => f.sourceUrl), asins.length === 1 ? whole : own.map((f) => f.text).join("\n"));
    return { asin, name: named.ok ? named.name : null, topic: !named.ok };
  });
}

interface WantedOffer {
  offer: Offer;
  name: string | null;
  topic: boolean;
}

/** Los productos de otras tiendas, sin repetir. `whole` es el mensaje entero, si solo habla de uno. */
function wantedOffers(found: { offer: Offer; text: string }[], whole: string | null): WantedOffer[] {
  const urls = [...new Set(found.map((f) => f.offer.url))];
  return urls.map((url) => {
    const own = found.filter((f) => f.offer.url === url);
    const { offer } = own[0];
    const named = offerName(offer.title, urls.length === 1 && whole !== null ? whole : own.map((f) => f.text).join("\n"));
    return { offer, name: named.ok ? named.name : null, topic: !named.ok };
  });
}

const nameOf = (raw: string): Omit<Wanted, "asin"> => {
  const check = checkAnswer(raw);
  return { name: check.ok ? check.name : null, topic: !check.ok && check.reason === "topic" };
};

/** Un nombre por línea, en el orden de la referencia. Se admite que vayan numerados. */
function answeredNames(asked: string[], text: string): Wanted[] {
  if (asked.length === 1) return [{ asin: asked[0], ...nameOf(text) }];
  const lines = answerLines(text);
  return asked.map((asin, i) => ({ asin, ...nameOf(lines[i] ?? "") }));
}

/** La base de datos admite un producto por aviso: los siguientes llevan un número propio, negativo para que no choque con los de Telegram. */
const updateIdFor = (updateId: number, position: number) => (position === 0 ? updateId : -(updateId * MAX_PRODUCTS + position));

/**
 * Un mensaje editado pasa por el mismo camino, pero el bot solo habla si así añade algo nuevo:
 * lo que ya estaba, o lo que apuntó, ya lo dijo al llegar el mensaje.
 */
export async function handleGroupMessage(m: GroupMessage, given: GroupDeps): Promise<void> {
  let added = false;
  const onPublished = () => {
    added = true;
    given.onPublished();
  };
  const deps: GroupDeps = { ...given, onPublished, reply: async (...args) => (m.edited && !added ? undefined : given.reply(...args)) };
  const all = m.links.map((link, i) => ({ link, text: m.linkTexts[i] ?? "" }));
  const isAmazon = (link: string) => isAmazonHost(link) || isShortLink(link);
  const links = all.filter(({ link }) => isAmazon(link));
  const elsewhere = deps.offers ? all.filter(({ link }) => !isAmazon(link) && !looksLikeAmazon(link)).slice(0, MAX_PRODUCTS) : [];
  const asked = links.length === 0 && m.replyToBot ? askedProducts(m.replyToBot).slice(0, MAX_PRODUCTS) : [];
  const lookalike = links.length === 0 && asked.length === 0 && m.links.some(looksLikeAmazon);
  if (links.length === 0 && asked.length === 0 && !lookalike && elsewhere.length === 0) return;
  if (!(await deps.active(m.chatId))) return;
  const read = await Promise.all(elsewhere.map(async ({ link, text }) => ({ text, result: await deps.offers!.read(link) })));
  const fromStores = read.flatMap(({ text, result }) => (result ? [{ text, result }] : []));
  if (lookalike && fromStores.length === 0) {
    if (!m.edited) await deps.onUnknown(m.links.filter(looksLikeAmazon), m.chatId);
    return deps.reply(m, TEXT.unknown);
  }

  let wanted: Wanted[];
  const problems: Problem[] = [];
  let offers: WantedOffer[] = [];
  if (asked.length && fromStores.length === 0) {
    // El bot no pide el nombre: una respuesta sin uno es conversación, y se deja estar.
    wanted = answeredNames(asked, m.text).filter((w) => w.name || w.topic);
    if (wanted.length === 0) return;
  } else {
    const pages = await Promise.all(links.map(async ({ link, text }) => ({ link, text, ...(await readLink(link)) })));
    const found = pages.filter((r) => r.ok);
    // Con productos de varias tiendas, el mensaje entero no habla de ninguno en concreto.
    wanted = wantedProducts(found, fromStores.length ? found.map((f) => f.text).join("\n") : m.text);
    offers = wantedOffers(fromStores.flatMap(({ text, result }) => (result.ok ? [{ text, offer: result.offer }] : [])), found.length ? null : m.text);
    problems.push(...pages.flatMap((r) => (r.ok || !r.problem ? [] : [r.problem])), ...fromStores.flatMap(({ result }) => (result.ok ? [] : [result.problem])));
    const unknown = pages.flatMap((r) => (!r.ok && (r.problem === "unknown" || r.problem === "noAnswer") ? [r.link] : []));
    if (unknown.length && !m.edited) await deps.onUnknown(unknown, m.chatId);
    if (wanted.length + offers.length === 0) return problems.length ? deps.reply(m, TEXT[problems[0]]) : undefined;
  }

  const summary: Summary = { added: [], existing: [], unnamed: [], problems: problems.map((p) => `Un enlace: ${SHORT[p]}`) };
  // Si el mensaje trae un solo producto, la respuesta es la de siempre. Un enlace de más que no vale no la cambia.
  const items: (Wanted | WantedOffer)[] = [...wanted, ...offers];
  const single = items.length === 1;
  const label = (w: Wanted | WantedOffer) => w.name ?? ("offer" in w ? `Un producto de ${w.offer.store}` : `Producto ${w.asin}`);
  const fail = (w: Wanted | WantedOffer, problem: Problem) => (single ? deps.reply(m, TEXT[problem]) : void summary.problems.push(`${label(w)}: ${SHORT[problem]}`));

  let handled = 0;
  try {
    for (const [i, w] of items.slice(0, MAX_PRODUCTS).entries()) {
      if (w.topic) {
        await fail({ ...w, name: null }, "topic");
        continue;
      }
      const message = { ...m, updateId: updateIdFor(m.updateId, i) };
      let result: Published;
      if ("offer" in w) {
        if (!w.name) {
          await fail(w, "storeNoName");
          continue;
        }
        const { store, url, affiliateUrl, ref } = w.offer;
        result = await deps.offers!.publish(message, { store, url, affiliateUrl, name: w.name, slug: productSlug(w.name, ref)!, categoryId: guessCategory(w.name) });
      } else {
        if (w.name && isUnbranded(w.name)) {
          await fail(w, "unbranded");
          continue;
        }
        result = await deps.publish(message, { asin: w.asin, name: w.name, slug: productSlug(w.name, w.asin), categoryId: w.name ? guessCategory(w.name) : "otros" });
      }
      handled++;
      if (result.outcome === "published") summary.added.push({ name: result.name!, slug: result.slug! });
      if (result.outcome === "existing") summary.existing.push({ name: result.name!, slug: result.slug! });
      if (result.outcome === "needs_name" && !("offer" in w)) summary.unnamed.push(w.asin);
      if (result.outcome === "blocked") await fail(w, "blocked");
    }
  } catch (e) {
    // Sin nada hecho, Telegram repite el aviso entero. Con algo ya publicado, repetirlo lo daría por visto: se cuenta lo que hay.
    if (handled === 0) throw e;
    console.error(`[telegram] Un mensaje con varios productos se ha quedado a medias: ${e instanceof Error ? e.message : "error desconocido"}`);
    summary.problems.push("Los demás: algo ha fallado. Vuelve a enviarlos");
  }
  if (summary.added.length) deps.onPublished();

  if (single) {
    const [page] = [...summary.added, ...summary.existing];
    if (page) return deps.reply(m, productReply(summary.added.length > 0, page.name, page.slug));
    if (summary.unnamed.length) return deps.reply(m, noted(wanted[0].asin));
    return;
  }
  if (items.length > MAX_PRODUCTS) summary.problems.push(`Solo miro los ${MAX_PRODUCTS} primeros productos de cada mensaje. Envía los demás en otro, sin repetir estos`);
  if (summary.added.length + summary.existing.length + summary.unnamed.length + summary.problems.length === 0) return;
  return deps.reply(m, summaryReply(summary), { noPreview: true });
}

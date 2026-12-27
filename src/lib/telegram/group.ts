/**
 * Mensajes de un grupo: si alguien envía enlaces de Amazon, los productos se publican y
 * el bot contesta con sus fichas en Chollista. No pasa por revisión: ver docs/GRUPO.md.
 *
 * No se guarda quién escribe ni qué dice. Lo que no lleva un enlace de Amazon se descarta sin mirar.
 */
import { isUnbranded } from "../dropshipping";
import { MAX_PER_PERSON, type Allowance } from "./allowance";
import { readLink } from "./amazon-link";
import { checkAnswer, guessCategory, productName, productSlug } from "./group-rules";
import { answerLines, askedProducts, noted, productReply, summaryReply, type Reply, type Summary } from "./replies";
import { isAmazonHost, isShortLink, looksLikeAmazon } from "./short-links";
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
  /** Cuántos productos nuevos puede añadir hoy quien escribe. */
  allowance: Allowance;
  reply: Reply;
  /** Enlaces que parecen de Amazon y el bot no ha entendido, para saber si hay que enseñarle un acortador nuevo. */
  onUnknown(links: string[]): Promise<void>;
  /** Hay un producto nuevo: la web tiene que enseñarlo antes de enviar su enlace. */
  onPublished(): void;
}

/** Productos de un mismo mensaje. El resto se tiene que enviar en otro. */
export const MAX_PRODUCTS = 10;

const TEXT = {
  topic: "Ese tipo de producto no lo publicamos en Chollista.",
  unbranded: "Ese producto figura en Amazon sin marca, y esos no los publicamos: muchos son reventas de artículos más baratos en otras tiendas. Si encuentras uno parecido de una marca, envíalo.",
  blocked: "Ese producto no lo puedo añadir. Si crees que es un error, díselo a quien administra el grupo.",
  limit: "Hoy ya hemos añadido muchos productos entre todos y no caben más. Prueba mañana.",
  personal: `Hoy ya has añadido ${MAX_PER_PERSON} productos, el máximo por persona. Mañana puedes seguir.`,
  unknown: "No reconozco ese enlace. Abre el producto en amazon.es, copia su enlace y envíalo aquí.",
  country: "Ese enlace es de Amazon de otro país. Busca el producto en amazon.es y envía su enlace.",
  notProduct: "Ese enlace no lleva a un producto, sino a otra página de Amazon. Abre el producto que quieras y envía su enlace.",
  noAnswer: "Ese enlace corto no funciona ahora mismo. Prueba más tarde o envía el enlace largo, el que sale al abrir el producto en amazon.es.",
};

/** Las mismas explicaciones, en una línea de una lista. */
const SHORT = {
  topic: "no publicamos ese tipo de producto",
  unbranded: "figura sin marca, y esos no los publicamos",
  blocked: "no lo puedo añadir",
  limit: "hoy ya no caben más; prueba mañana",
  unknown: "no reconozco el enlace",
  country: "es de Amazon de otro país",
  notProduct: "no lleva a un producto",
  noAnswer: "el enlace corto no funciona ahora; prueba más tarde",
};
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
  const links = m.links.map((link, i) => ({ link, text: m.linkTexts[i] ?? "" })).filter(({ link }) => isAmazonHost(link) || isShortLink(link));
  const asked = links.length === 0 && m.replyToBot ? askedProducts(m.replyToBot).slice(0, MAX_PRODUCTS) : [];
  const lookalike = links.length === 0 && asked.length === 0 && m.links.some(looksLikeAmazon);
  if (links.length === 0 && asked.length === 0 && !lookalike) return;
  if (!(await deps.active(m.chatId))) return;
  if (lookalike) {
    if (!m.edited) await deps.onUnknown(m.links.filter(looksLikeAmazon));
    return deps.reply(m, TEXT.unknown);
  }

  let wanted: Wanted[];
  const problems: Problem[] = [];
  if (asked.length) {
    // El bot no pide el nombre: una respuesta sin uno es conversación, y se deja estar.
    wanted = answeredNames(asked, m.text).filter((w) => w.name || w.topic);
    if (wanted.length === 0) return;
  } else {
    const read = await Promise.all(links.map(async ({ link, text }) => ({ link, text, ...(await readLink(link)) })));
    wanted = wantedProducts(read.filter((r) => r.ok), m.text);
    problems.push(...read.flatMap((r) => (r.ok || !r.problem ? [] : [r.problem])));
    const unknown = read.flatMap((r) => (!r.ok && (r.problem === "unknown" || r.problem === "noAnswer") ? [r.link] : []));
    if (unknown.length && !m.edited) await deps.onUnknown(unknown);
    if (wanted.length === 0) return problems.length ? deps.reply(m, TEXT[problems[0]]) : undefined;
  }

  // Pasado su máximo, se envía sin nombre: así la base de datos contesta si el producto ya está, pero no lo crea.
  let left = await deps.allowance.left(m, wanted.length);
  let refused = 0;
  const summary: Summary = { added: [], existing: [], unnamed: [], problems: problems.map((p) => `Un enlace: ${SHORT[p]}`) };
  // Si el mensaje trae un solo producto, la respuesta es la de siempre. Un enlace de más que no vale no la cambia.
  const single = wanted.length === 1;
  // A quien da al bot un nombre se le contesta siempre.
  const explainLimit = async (text: string) => {
    if (!m.edited && (asked.length > 0 || (await deps.allowance.shouldExplain(m)))) await deps.reply(m, text);
  };
  const fail = (w: Wanted, problem: Problem) => (single ? (problem === "limit" ? explainLimit(TEXT.limit) : deps.reply(m, TEXT[problem])) : void summary.problems.push(`${w.name ?? `Producto ${w.asin}`}: ${SHORT[problem]}`));

  let handled = 0;
  try {
    for (const [i, w] of wanted.slice(0, MAX_PRODUCTS).entries()) {
      if (w.topic) {
        await fail({ ...w, name: null }, "topic");
        continue;
      }
      if (w.name && isUnbranded(w.name)) {
        await fail(w, "unbranded");
        continue;
      }
      const allowed = left > 0;
      const name = allowed ? w.name : null;
      const result = await deps.publish(
        { ...m, updateId: updateIdFor(m.updateId, i) },
        { asin: w.asin, name, slug: productSlug(name, w.asin), categoryId: name ? guessCategory(name) : "otros" },
      );
      handled++;
      if (result.outcome === "published") {
        left--;
        summary.added.push({ name: result.name!, slug: result.slug! });
      }
      if (result.outcome === "existing") summary.existing.push({ name: result.name!, slug: result.slug! });
      if (result.outcome === "needs_name" && !allowed) refused++;
      else if (result.outcome === "needs_name") summary.unnamed.push(w.asin);
      if (result.outcome === "blocked" || result.outcome === "limit") await fail(w, result.outcome);
    }
  } catch (e) {
    // Sin nada hecho, Telegram repite el aviso entero. Con algo ya publicado, repetirlo lo daría por visto: se cuenta lo que hay.
    if (handled === 0) throw e;
    console.error(`[telegram] Un mensaje con varios productos se ha quedado a medias: ${e instanceof Error ? e.message : "error desconocido"}`);
    summary.problems.push("Los demás: algo ha fallado. Vuelve a enviarlos");
  }
  if (summary.added.length) {
    deps.onPublished();
    await deps.allowance.spend(m, summary.added.length);
  }

  if (single) {
    const [page] = [...summary.added, ...summary.existing];
    if (page) return deps.reply(m, productReply(summary.added.length > 0, page.name, page.slug));
    if (refused) return explainLimit(TEXT.personal);
    if (summary.unnamed.length) return deps.reply(m, noted(wanted[0].asin));
    return;
  }
  if (refused > 0) summary.problems.push(`${refused === 1 ? "Un producto" : `${refused} productos`}: hoy ya has añadido ${MAX_PER_PERSON}, el máximo por persona; prueba mañana`);
  if (wanted.length > MAX_PRODUCTS) summary.problems.push(`Solo miro los ${MAX_PRODUCTS} primeros productos de cada mensaje. Envía los demás en otro, sin repetir estos`);
  if (summary.added.length + summary.existing.length + summary.unnamed.length + summary.problems.length === 0) return;
  return deps.reply(m, summaryReply(summary), { noPreview: true });
}

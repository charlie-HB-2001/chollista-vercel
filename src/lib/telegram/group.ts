/**
 * Mensajes de un grupo: si alguien envía enlaces de Amazon, los productos se publican y
 * el bot contesta con sus fichas en Chollista. No pasa por revisión: ver docs/GRUPO.md.
 *
 * No se guarda quién escribe ni qué dice. Lo que no lleva un enlace de Amazon se descarta sin mirar.
 */
import { parseAmazonUrl } from "../catalog/validators";
import { checkName, guessCategory, productName, productSlug } from "./group-rules";
import { askedProducts, askName, badName, productReply, summaryReply, type Reply, type Summary } from "./replies";
import { followShortUrl, isAmazonHost, isShortLink, looksLikeAmazon } from "./short-links";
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

/** Productos de un mismo mensaje. El resto se tiene que enviar en otro. */
export const MAX_PRODUCTS = 10;

const TEXT = {
  topic: "Ese tipo de producto no se publica en Chollista.",
  blocked: "Ese producto no está disponible en Chollista.",
  limit: "Hoy ya hemos añadido muchos productos. Prueba mañana.",
  unknown: "No reconozco ese enlace. Envía el de la ficha de un producto de Amazon España (amazon.es).",
  country: "Ese enlace no es de Amazon España. Busca el producto en amazon.es y envía su enlace.",
  notProduct: "Ese enlace no es de un producto: puede ser una búsqueda, una lista o una página de ofertas. Abre el producto que quieras y envía el enlace de su ficha.",
  noAnswer: "Ese enlace corto no responde ahora mismo. Prueba dentro de un rato o envía el enlace largo, el de la ficha en amazon.es.",
};

/** Las mismas explicaciones, en una línea de una lista. */
const SHORT = {
  topic: "no es un tipo de producto que publiquemos",
  blocked: "no está disponible en Chollista",
  limit: "hoy ya hemos añadido muchos; prueba mañana",
  unknown: "no reconozco el enlace",
  country: "no es de Amazon España",
  notProduct: "no es la ficha de un producto",
  noAnswer: "el enlace corto no responde ahora; prueba dentro de un rato",
};
type Problem = keyof typeof TEXT;

/** bit.ly sirve para cualquier web: solo interesa si acaba en Amazon. */
const isGenericShort = (link: string) => new URL(link).hostname === "bit.ly";
const isSpain = (link: string) => /(^|\.)amazon\.es$/.test(new URL(link).hostname);

type LinkResult = { ok: true; asin: string; sourceUrl: string } | { ok: false; problem: Problem | null };

/** Producto al que lleva un enlace, o qué le pasa; `problem: null` si no tiene que ver con Amazon. */
async function readLink(link: string): Promise<LinkResult> {
  let url = link;
  if (isShortLink(link)) {
    const target = await followShortUrl(link);
    if (!target.ok) return { ok: false, problem: isGenericShort(link) ? null : target.reason === "no_answer" ? "noAnswer" : "unknown" };
    url = target.url;
  }
  const parsed = parseAmazonUrl(url);
  if (parsed.ok) return { ok: true, asin: parsed.value.asin, sourceUrl: parsed.value.sourceUrl };
  return { ok: false, problem: isSpain(url) ? "notProduct" : "country" };
}

interface Wanted {
  asin: string;
  name: string | null;
  topic: boolean;
}

/** Une los enlaces que llevan al mismo producto y busca su nombre. */
function wantedProducts(found: { asin: string; sourceUrl: string; text: string }[], whole: string): Wanted[] {
  const asins = [...new Set(found.map((f) => f.asin))];
  return asins.map((asin) => {
    const own = found.filter((f) => f.asin === asin);
    // Con un solo producto, todo el mensaje habla de él.
    const named = productName(own.map((f) => f.sourceUrl), asins.length === 1 ? whole : own.map((f) => f.text).join("\n"));
    return { asin, name: named.ok ? named.name : null, topic: !named.ok };
  });
}

const nameOf = (raw: string): Omit<Wanted, "asin"> => {
  const check = checkName(raw);
  return { name: check.ok ? check.name : null, topic: !check.ok && check.reason === "topic" };
};

/** Un nombre por línea, en el orden en que se preguntaron. Se admite que vayan numerados. */
function answeredNames(asked: string[], text: string): Wanted[] {
  if (asked.length === 1) return [{ asin: asked[0], ...nameOf(text) }];
  const lines = text.split("\n").map((l) => l.replace(/^\s*(?:\d{1,2}[.)]|[-•])\s+/, "").trim()).filter(Boolean);
  return asked.map((asin, i) => ({ asin, ...nameOf(lines[i] ?? "") }));
}

/** La base de datos admite un producto por aviso: los siguientes llevan un número propio, negativo para que no choque con los de Telegram. */
const updateIdFor = (updateId: number, position: number) => (position === 0 ? updateId : -(updateId * MAX_PRODUCTS + position));

export async function handleGroupMessage(m: GroupMessage, deps: GroupDeps): Promise<void> {
  const links = m.links.map((link, i) => ({ link, text: m.linkTexts[i] ?? "" })).filter(({ link }) => isAmazonHost(link) || isShortLink(link));
  const asked = links.length === 0 && m.replyToBot ? askedProducts(m.replyToBot).slice(0, MAX_PRODUCTS) : [];
  const lookalike = links.length === 0 && asked.length === 0 && m.links.some(looksLikeAmazon);
  if (links.length === 0 && asked.length === 0 && !lookalike) return;
  if (!(await deps.active(m.chatId))) return;
  if (lookalike) return deps.reply(m, TEXT.unknown);

  let wanted: Wanted[];
  const problems: Problem[] = [];
  if (asked.length) wanted = answeredNames(asked, m.text);
  else {
    const read = await Promise.all(links.map(async ({ link, text }) => ({ text, ...(await readLink(link)) })));
    wanted = wantedProducts(read.filter((r) => r.ok), m.text);
    problems.push(...read.flatMap((r) => (r.ok || !r.problem ? [] : [r.problem])));
    if (wanted.length === 0) return problems.length ? deps.reply(m, TEXT[problems[0]]) : undefined;
  }

  const tooMany = wanted.length - MAX_PRODUCTS;
  const summary: Summary = { added: [], existing: [], unnamed: [], problems: problems.map((p) => `Un enlace: ${SHORT[p]}`) };
  // Si el mensaje trae un solo producto, la respuesta es la de siempre. Un enlace de más que no vale no la cambia.
  const single = wanted.length === 1;
  const fail = (w: Wanted, problem: Problem) => (single ? deps.reply(m, TEXT[problem]) : void summary.problems.push(`${w.name ?? `Producto ${w.asin}`}: ${SHORT[problem]}`));

  let handled = 0;
  try {
    for (const [i, w] of wanted.slice(0, MAX_PRODUCTS).entries()) {
      if (w.topic) {
        await fail({ ...w, name: null }, "topic");
        continue;
      }
      const result = await deps.publish(
        { ...m, updateId: updateIdFor(m.updateId, i) },
        { asin: w.asin, name: w.name, slug: productSlug(w.name, w.asin), categoryId: w.name ? guessCategory(w.name) : "otros" },
      );
      handled++;
      if (result.outcome === "published") summary.added.push({ name: result.name!, slug: result.slug! });
      if (result.outcome === "existing") summary.existing.push({ name: result.name!, slug: result.slug! });
      if (result.outcome === "needs_name") summary.unnamed.push(w.asin);
      if (result.outcome === "blocked" || result.outcome === "limit") await fail(w, result.outcome);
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
    if (summary.unnamed.length) return deps.reply(m, asked.length ? badName(wanted[0].asin) : askName(wanted[0].asin), { ask: true });
    return;
  }
  if (tooMany > 0) summary.problems.push(`Solo miro ${MAX_PRODUCTS} productos por mensaje. Envía en otro los ${tooMany} que faltan`);
  if (summary.added.length + summary.existing.length + summary.unnamed.length + summary.problems.length === 0) return;
  return deps.reply(m, summaryReply(summary), { noPreview: true, ...(summary.unnamed.length > 0 && { ask: true }) });
}

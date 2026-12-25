/** Lo que contesta el bot, en grupos y en canales. */
import { productPath, site } from "../site";

/** Mensaje al que se contesta. */
export interface ReplyTarget {
  chatId: number;
  messageId: number;
}
export interface ReplyOptions {
  /** Abre en Telegram el cuadro para responder. */
  ask?: boolean;
  /** Sin la vista previa del primer enlace, que en una lista solo enseñaría uno de los productos. */
  noPreview?: boolean;
}
export type Reply = (to: ReplyTarget, text: string, options?: ReplyOptions) => Promise<void>;

const REF = /\(ref\. ([A-Z0-9]{10}(?: [A-Z0-9]{10})*)\)\s*$/;
/** Productos por los que preguntaba un mensaje del bot, en orden; vacío si no era una pregunta. */
export const askedProducts = (text: string): string[] => REF.exec(text)?.[1].split(" ") ?? [];
/** Líneas de una respuesta a varios nombres. Se admite que vayan numeradas. */
export const answerLines = (text: string): string[] => text.split("\n").map((l) => l.replace(/^\s*(?:\d{1,2}[.)]|[-•])\s+/, "").trim()).filter(Boolean);

export const askName = (asin: string) => `¿Qué producto es? Responde a este mensaje con su nombre, por ejemplo «Botella térmica de acero de 1 litro», y lo añado a Chollista. (ref. ${asin})`;
export const badName = (asin: string) => `Ese nombre no me vale. Responde a este mensaje solo con el nombre del producto: al menos dos palabras, sin precios, enlaces ni preguntas. (ref. ${asin})`;

const AFFILIATE = "El botón de la ficha lleva a Amazon con nuestro enlace de afiliado: si compras, recibimos una comisión y tú pagas lo mismo.";
export const AFFILIATE_SEVERAL = AFFILIATE.replace("de la ficha", "de cada ficha");
const pageUrl = (slug: string) => `${site.url}${productPath({ slug })}`;

export const productReply = (isNew: boolean, name: string, slug: string) => `${isNew ? "Ya está en Chollista" : "Lo tenemos en Chollista"}: ${name}\n${pageUrl(slug)}\n\n${AFFILIATE}`;

/** Direcciones de las fichas que lleva un mensaje del bot, en orden. Van solas en su línea, así que un nombre no puede imitarlas. */
export const sentPages = (text: string): string[] => [...text.matchAll(/^https?:\/\/[^\s/]+\/producto\/([a-z0-9-]+)$/gm)].map((m) => m[1]);
export const correctedReply = (name: string, slug: string) => `Nombre corregido: ${name}\n${pageUrl(slug)}\n\n${AFFILIATE}`;

export const listReply = (title: string, items: { name: string; slug: string }[]) => `${title}:\n${items.map((p) => `• ${p.name}\n${pageUrl(p.slug)}`).join("\n")}`;

export interface Summary {
  added: { name: string; slug: string }[];
  existing: { name: string; slug: string }[];
  /** Productos sin un nombre que se pueda publicar. */
  unnamed: string[];
  /** Lo que no se ha añadido y por qué. */
  problems: string[];
}

/** Respuesta a un mensaje con varios productos: una sola, para no llenar el grupo. */
export function summaryReply({ added, existing, unnamed, problems }: Summary): string {
  const list = (title: string, items: Summary["added"]) => (items.length ? listReply(title, items) : null);
  const ask =
    unnamed.length === 0
      ? null
      : unnamed.length === 1
        ? `Me falta el nombre de este:\nhttps://www.amazon.es/dp/${unnamed[0]}\nResponde a este mensaje con su nombre y lo añado. (ref. ${unnamed[0]})`
        : `Me falta el nombre de estos ${unnamed.length}:\n${unnamed.map((a, i) => `${i + 1}. https://www.amazon.es/dp/${a}`).join("\n")}\nResponde a este mensaje con un nombre en cada línea, en ese orden, y los añado. (ref. ${unnamed.join(" ")})`;
  return [
    list("Ya en Chollista", added),
    list("Ya los teníamos", existing),
    problems.length ? `Sin añadir:\n${problems.map((p) => `• ${p}`).join("\n")}` : null,
    added.length + existing.length > 0 ? AFFILIATE_SEVERAL : null,
    // Al final: la referencia se busca en el último renglón.
    ask,
  ]
    .filter(Boolean)
    .join("\n\n");
}

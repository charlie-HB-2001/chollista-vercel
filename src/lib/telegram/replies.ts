/** Lo que contesta el bot, en grupos y en canales. */
import { productPath, site } from "../site";

/** Mensaje al que se contesta. */
export interface ReplyTarget {
  chatId: number;
  messageId: number;
}
export interface ReplyOptions {
  /** Sin la vista previa del primer enlace, que en una lista solo enseñaría uno de los productos. */
  noPreview?: boolean;
}
export type Reply = (to: ReplyTarget, text: string, options?: ReplyOptions) => Promise<void>;

const REF = /\(ref\. ([A-Z0-9]{10}(?: [A-Z0-9]{10})*)\)\s*$/;
/** Productos sin nombre que citaba un mensaje del bot, en orden; vacío si no citaba ninguno. Quien quiera puede responder con el nombre, aunque el bot no lo pide. */
export const askedProducts = (text: string): string[] => REF.exec(text)?.[1].split(" ") ?? [];
/** Líneas de una respuesta a varios nombres. Se admite que vayan numeradas. */
export const answerLines = (text: string): string[] => text.split("\n").map((l) => l.replace(/^\s*(?:\d{1,2}[.)]|[-•])\s+/, "").trim()).filter(Boolean);

/** El nombre lo averigua después la búsqueda de docs/GRUPO.md. */
export const noted = (asin: string) => `Apuntado. Lo añado a Chollista en cuanto encuentre su nombre; no tienes que hacer nada. (ref. ${asin})`;

const AFFILIATE = "El enlace a Amazon de esa página es de afiliado: si compras, recibimos una comisión y tú pagas lo mismo.";
export const AFFILIATE_SEVERAL = AFFILIATE.replace("El enlace a Amazon de esa página es", "Los enlaces a Amazon de esas páginas son");
const pageUrl = (slug: string) => `${site.url}${productPath({ slug })}`;

export const productReply = (isNew: boolean, name: string, slug: string) => `${isNew ? "Añadido a Chollista" : "Ya estaba en Chollista"}: ${name}\n${pageUrl(slug)}\n\n${AFFILIATE}`;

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
  const pending =
    unnamed.length === 0
      ? null
      : unnamed.length === 1
        ? `Apuntado otro producto. Lo añado en cuanto encuentre su nombre; no tienes que hacer nada. (ref. ${unnamed[0]})`
        : `Apuntados ${unnamed.length} productos. Los añado en cuanto encuentre sus nombres; no tienes que hacer nada. (ref. ${unnamed.join(" ")})`;
  return [
    list(added.length === 1 ? "Añadido a Chollista" : "Añadidos a Chollista", added),
    list(existing.length === 1 ? "Ya estaba en Chollista" : "Ya estaban en Chollista", existing),
    problems.length ? `No he añadido:\n${problems.map((p) => `• ${p}`).join("\n")}` : null,
    added.length + existing.length > 0 ? AFFILIATE_SEVERAL : null,
    // Al final: la referencia se busca en el último renglón.
    pending,
  ]
    .filter(Boolean)
    .join("\n\n");
}

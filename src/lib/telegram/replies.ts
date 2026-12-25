/** Lo que contesta el bot, en grupos y en canales. */
import { productPath, site } from "../site";

/** Mensaje al que se contesta. */
export interface ReplyTarget {
  chatId: number;
  messageId: number;
}
/** `ask` abre en Telegram el cuadro para responder. */
export type Reply = (to: ReplyTarget, text: string, ask?: boolean) => Promise<void>;

const REF = /\(ref\. ([A-Z0-9]{10})\)\s*$/;
/** Producto por el que preguntaba un mensaje del bot; null si no era una pregunta. */
export const askedProduct = (text: string): string | null => REF.exec(text)?.[1] ?? null;

export const askName = (asin: string) => `¿Qué producto es? Responde a este mensaje con su nombre, por ejemplo «Botella térmica de acero de 1 litro», y lo añado a Chollista. (ref. ${asin})`;
export const badName = (asin: string) => `Ese nombre no me vale. Responde a este mensaje solo con el nombre del producto: al menos dos palabras, sin precios, enlaces ni preguntas. (ref. ${asin})`;
export const productReply = (isNew: boolean, name: string, slug: string) =>
  `${isNew ? "Ya está en Chollista" : "Lo tenemos en Chollista"}: ${name}\n${site.url}${productPath({ slug })}\n\nEl botón de la ficha lleva a Amazon con nuestro enlace de afiliado: si compras, recibimos una comisión y tú pagas lo mismo.`;

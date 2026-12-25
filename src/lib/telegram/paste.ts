/** Lectura de un mensaje pegado a mano en el panel, sin pasar por el bot. */

/** Direcciones que contiene un texto, sin repetir. Admite las que van sin «https://», como «amzn.to/abc». */
export function linksInText(text: string): string[] {
  const found = text.match(/(?:https?:\/\/|\b(?:www\.)?(?:amazon\.es|amzn\.to|amzn\.eu|a\.co|amzlink\.to|bit\.ly)\/)[^\s<>"«»]+/gi) ?? [];
  return [...new Set(found.map((l) => l.replace(/[.,;:!?)\]}…]+$/, "")).map((l) => (/^https?:\/\//i.test(l) ? l : `https://${l}`)))].slice(0, 20);
}

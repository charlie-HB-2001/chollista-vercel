/** Qué texto de un mensaje habla de cada uno de sus enlaces. */
import { nameInText } from "./group-rules";

/** Dónde está cada enlace en un texto ya guardado; null si alguno no se ve, porque va debajo de unas palabras o en un botón. */
export function visibleSpans(text: string, links: string[]): LinkSpan[] | null {
  const spans = links.map((url) => {
    for (const shown of [url, url.replace(/^https?:\/\//i, "")]) {
      for (let start = text.indexOf(shown); start !== -1; start = text.indexOf(shown, start + 1)) {
        const end = start + shown.length;
        // «amzn.to/ab» no es el principio de «amzn.to/abc».
        if (!/[\p{L}\p{N}/?&=%_-]/u.test(text.slice(end, end + 1))) return { url, start, end };
      }
    }
    return null;
  });
  return spans.every((s) => s !== null) ? spans : null;
}

export interface LinkSpan {
  url: string;
  /** Posición en el texto. Si el enlace va debajo de unas palabras, la de esas palabras. */
  start: number;
  end: number;
}

const hasLetters = (s: string) => /\p{L}/u.test(s);

/**
 * El nombre de cada producto puede ir en la línea de su enlace, encima o debajo. Se decide para el
 * mensaje entero, porque mezclar criterios pondría a un producto el nombre de otro.
 */
export function textByLink(text: string, links: LinkSpan[]): string[] {
  if (links.length < 2) return links.map(() => text);
  // En orden de aparición, aunque Telegram los entregue de otra forma.
  const spans = links.map((l, i) => ({ ...l, i })).sort((a, b) => a.start - b.start);
  const out = links.map(() => "");
  const put = (piece: (n: number) => string) => spans.forEach((s, n) => (out[s.i] = piece(n)));

  // Cada enlace en una línea distinta, y alguna con el nombre al lado.
  const lines = spans.map((s) => {
    const to = text.indexOf("\n", s.end);
    return { from: text.lastIndexOf("\n", s.start - 1) + 1, to: to === -1 ? text.length : to };
  });
  const beside = lines.map(({ from, to }) => text.slice(from, to));
  const oneEach = new Set(lines.map((l) => l.from)).size === lines.length;
  if (oneEach && beside.some((line) => nameInText(line) !== null)) put((n) => beside[n]);
  else {
    const first = text.slice(0, spans[0].start);
    const last = text.slice(spans.at(-1)!.end);
    const below = !hasLetters(first) || (nameInText(first) === null && nameInText(last) !== null);
    put((n) => (below ? text.slice(spans[n].start, spans[n + 1]?.start) : text.slice(spans[n - 1]?.end ?? 0, spans[n].end)));
  }
  return out;
}

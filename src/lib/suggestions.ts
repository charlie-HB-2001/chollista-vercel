import { normalize } from "./format";
import { byRelevance, createSearch } from "./search";
import type { SearchItem } from "./search-index";

/** Un producto que está en Chollos y en Favoritos se propone una vez. */
const unique = (items: SearchItem[]) => items.filter((item, i) => item.kind === "guide" || items.findIndex((o) => o.productId === item.productId) === i);

/**
 * Qué enseñar a quien no ha encontrado lo que buscaba: lo que coincide en el resto de la web
 * o, si no hay nada, lo que tenga alguna de sus palabras, primero lo que tenga más.
 * Lo parecido por errata solo cuenta con la búsqueda entera, donde la página ya lo avisa.
 */
export function suggestionsFor(query: string, index: SearchItem[], limit = 4): SearchItem[] {
  const texts = index.map((i) => i.searchText);
  const search = createSearch(query, texts);
  const exact = query.trim() ? index.filter((i) => search.matches(i.searchText)) : [];
  if (exact.length) return unique(byRelevance(exact, search)).slice(0, limit);

  const words = normalize(query).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
  const searches = [...new Set(words)].map((word) => ({ word, search: createSearch(word, texts) })).filter((s) => !s.search.approximate);
  // Una palabra suelta tiene que empezar igual: «esto» no es «gestos».
  const inside = (word: string, text: string) => text.includes(word) && !text.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(word));
  const found = index.map((item) => ({ item, score: searches.reduce((sum, { word, search: s }) => sum + (s.matches(item.searchText) && !inside(word, item.searchText) ? 1 + s.score(item) : 0), 0) }));
  return unique(found.filter((f) => f.score > 0).sort((a, b) => b.score - a.score).map((f) => f.item)).slice(0, limit);
}

/** Palabras de la última parte de una dirección: «/producto/arcos-cuchillos-6» son «arcos cuchillos 6». */
export function wordsInPath(pathname: string): string {
  const last = pathname.split("/").filter(Boolean).at(-1) ?? "";
  try {
    return decodeURIComponent(last).replace(/[-_.+]+/g, " ");
  } catch {
    return ""; // una dirección mal escrita
  }
}

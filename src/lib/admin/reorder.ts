/** Orden de los Favoritos de una categoría. Funciones puras, con pruebas en tests/reorder.test.ts. */

export interface Ordered {
  id: string;
  order: number;
  publishedAt: string | null;
}

/** El mismo orden que usa la web: por número y, a igual número, lo más reciente antes. */
export const byWebOrder = (a: Ordered, b: Ordered) => a.order - b.order || Date.parse(b.publishedAt ?? "0") - Date.parse(a.publishedAt ?? "0") || a.id.localeCompare(b.id);

/**
 * Números nuevos para dejar una categoría en el orden pedido. Devuelve solo los que cambian.
 *
 * Reparte los números que ya tenían esos productos, para no cambiar cómo se mezclan con los de otras categorías.
 * Los que llegan de Telegram comparten el 1000 y van por fecha: a partir del último que se ha movido se quedan así.
 */
export function newOrders(items: Ordered[], wanted: string[]): Map<string, number> {
  const current = [...items].sort(byWebOrder);
  const orderOf = new Map(current.map((i) => [i.id, i.order]));
  if (wanted.length !== current.length || new Set(wanted).size !== wanted.length || !wanted.every((id) => orderOf.has(id))) throw new Error("La lista no tiene los mismos productos");
  const last = current.findLastIndex((item, i) => item.id !== wanted[i]);
  if (last < 0) return new Map();

  const numbers = current.slice(0, last + 1).map((i) => i.order);
  // Sin empates, y por debajo del primero que no se ha movido.
  let next = current[last + 1]?.order ?? Infinity;
  for (let i = last; i >= 0; i--) next = numbers[i] = Math.min(numbers[i], next - 1);
  const all = numbers[0] < 0 ? wanted.map((_, i) => i + 1) : numbers; // no caben: se numera la categoría entera
  return new Map(all.flatMap((order, i) => (orderOf.get(wanted[i]) === order ? [] : [[wanted[i], order]])));
}

/** Mueve un elemento de una lista a otra posición. */
export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

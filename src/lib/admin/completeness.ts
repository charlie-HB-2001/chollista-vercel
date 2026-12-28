/** Qué le falta a cada ficha y cuáles parecen el mismo producto. Funciones puras, con pruebas en tests/completeness.test.ts. */
import type { Enum } from "./database.types";
import { terms } from "../telegram/suggest";

export type Gap = "enlace" | "descripcion" | "categoria" | "marca" | "palabras";

/** De lo que más importa a quien visita la web a lo que menos. */
export const gaps: { value: Gap; label: string; short: string; title: string; why: string }[] = [
  { value: "enlace", label: "Falta comprobar el enlace", short: "comprobar el enlace", title: "Enlace sin comprobar", why: "Mientras falte, no se enseña su botón de Amazon." },
  { value: "descripcion", label: "Falta una descripción propia", short: "descripción", title: "Descripción automática", why: "Llevan la frase genérica que se pone sola al publicarlos." },
  { value: "categoria", label: "Falta la categoría", short: "categoría", title: "Sin categoría propia", why: "Están en «Otros» y no salen al filtrar por su tema." },
  { value: "marca", label: "Falta la marca", short: "marca", title: "Sin marca", why: "Buscar por la marca no los encuentra si no está en el nombre. La API de Amazon también la usa para confirmarlos." },
  { value: "palabras", label: "Faltan palabras clave", short: "palabras clave", title: "Sin palabras clave", why: "Al buscar solo cuentan las palabras de su propia ficha." },
];

/** Final común de las descripciones que ponen Telegram (migración 0007) y «Preparar enlaces». */
const AUTOMATIC = /Consulta (?:en .{1,60}|allí) su precio, sus características y las opiniones\.$/;

interface Sheet {
  brand: string | null;
  description: string;
  category_id: string;
  keywords: string[];
  status: Enum<"product_status">;
  link_status: Enum<"link_status">;
}

/** Lo archivado o descartado no se completa: no se va a enseñar. */
export function missing(p: Sheet): Gap[] {
  if (p.status === "archived" || p.status === "rejected") return [];
  const tests: Record<Gap, boolean> = {
    enlace: p.link_status === "pending_review",
    descripcion: AUTOMATIC.test(p.description.trim()),
    categoria: p.category_id === "otros",
    marca: !p.brand,
    palabras: p.keywords.length === 0,
  };
  return gaps.map((g) => g.value).filter((g) => tests[g]);
}

interface Comparable {
  id: string;
  name: string;
  brand: string | null;
  asin: string | null;
  status: Enum<"product_status">;
  review_notes: string | null;
}

/** Nota interna con la que una persona dice que dos productos parecidos son distintos. */
export const differentNote = (asinOrId: string) => `Distinto de ${asinOrId}`;
const code = (p: Comparable) => p.asin ?? p.id;
const saidDifferent = (a: Comparable, b: Comparable) => (a.review_notes ?? "").split("\n").includes(differentNote(code(b)));

/** Medidas y cantidades: «1 m» y «2 m», o «talla 4» y «talla 5», son productos distintos. */
const numbers = (name: string) => [...new Set(name.match(/\d+(?:[.,]\d+)?/g) ?? [])].map((n) => n.replace(",", ".")).sort().join(" ");

const ALIKE = 0.7;
/** Una palabra que sale en más fichas que esto no ayuda a encontrar parecidos y haría lenta la comparación. */
const TOO_COMMON = 60;

/** Parejas de productos sin archivar que parecen el mismo, las más parecidas primero. Solo compara nombres: decide una persona. */
export function possibleDuplicates<T extends Comparable>(products: T[]): [T, T][] {
  const items = products
    .filter((p) => p.status !== "archived" && p.status !== "rejected")
    .map((product) => ({ product, words: terms(`${product.name} ${product.brand ?? ""}`), numbers: numbers(product.name) }));
  const byWord = new Map<string, number[]>();
  items.forEach(({ words }, i) => {
    for (const w of words) byWord.set(w, [...(byWord.get(w) ?? []), i]);
  });
  const found: { pair: [T, T]; score: number }[] = [];
  items.forEach((a, i) => {
    const near = new Set([...a.words].flatMap((w) => (byWord.get(w)!.length > TOO_COMMON ? [] : byWord.get(w)!.filter((j) => j > i))));
    for (const j of near) {
      const b = items[j];
      const shared = [...a.words].filter((w) => b.words.has(w)).length;
      const score = shared / (a.words.size + b.words.size - shared);
      if (shared < 2 || score < ALIKE || a.numbers !== b.numbers || saidDifferent(a.product, b.product) || saidDifferent(b.product, a.product)) continue;
      found.push({ pair: [a.product, b.product], score });
    }
  });
  return found.sort((x, y) => y.score - x.score).map((f) => f.pair);
}

/** Para cada producto que se va a dar de alta, por su ASIN, el más parecido del catálogo o de los otros nuevos. */
export function alikeTo(fresh: { asin: string; name: string; brand: string | null }[], catalog: Comparable[]): Map<string, { name: string; productId: string | null }> {
  const added = new Set(fresh.map((p) => p.asin));
  const candidates = fresh.map((p) => ({ ...p, id: p.asin, status: "active" as const, review_notes: null }));
  const found = new Map<string, { name: string; productId: string | null }>();
  for (const [a, b] of possibleDuplicates<Comparable>([...candidates, ...catalog])) {
    for (const [one, other] of [[a, b], [b, a]]) {
      if (added.has(one.id) && !found.has(one.id)) found.set(one.id, { name: other.name, productId: added.has(other.id) ? null : other.id });
    }
  }
  return found;
}

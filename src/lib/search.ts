import { normalize } from "./format";

/**
 * Búsqueda en los listados y en el buscador de toda la web.
 *
 * Cada palabra se busca primero tal cual. Solo si no aparece en ningún producto se
 * prueba, por este orden, con su singular y sus sinónimos, con palabras que suenan
 * igual y con erratas. Así, una búsqueda bien escrita nunca trae resultados de más.
 */
const STOP_WORDS = new Set(["a", "al", "con", "de", "del", "el", "en", "la", "las", "los", "o", "para", "por", "sin", "un", "una", "unos", "unas", "y"]);

/** Otras formas de llamar a lo que hay en el catálogo. Sin tildes y en minúsculas. */
const SYNONYMS: Record<string, string[]> = {
  cascos: ["auriculares"],
  earbuds: ["auriculares"],
  estufa: ["calefactor"],
  celular: ["movil"],
  smartphone: ["movil"],
  telefono: ["movil"],
  tele: ["television", "televisor"],
  tv: ["television", "televisor"],
  friegaplatos: ["lavavajillas"],
  camera: ["camara"],
  webcam: ["camara"],
  termo: ["termico"],
  tupper: ["taper", "fiambrera"],
  cream: ["crema"],
  maquinilla: ["afeitadora", "recortadora"],
  bateria: ["powerbank"],
  powerbank: ["bateria externa"],
};

const words = (s: string) => normalize(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** «cámaras» busca también «cámara»; las palabras cortas se dejan como están. */
function singular(word: string): string {
  if (word.length > 5 && /[^aeiou]es$/.test(word)) return word.slice(0, -2);
  return word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word;
}

/** Forma aproximada de cómo suena en español: b y v, h muda, s, z y c, ll e y, g y j. */
export function sound(word: string): string {
  return word
    .replace(/ch/g, "#")
    .replace(/h/g, "")
    .replace(/v/g, "b")
    .replace(/qu(?=[ei])/g, "k")
    .replace(/c(?=[ei])|z/g, "s")
    .replace(/c/g, "k")
    .replace(/ll/g, "y")
    .replace(/g(?=[ei])/g, "j")
    .replace(/(.)\1/g, "$1");
}

/** Letras cambiadas, de más, de menos o intercambiadas; deja de contar al pasar de `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], previous[j - 2] + 1);
    }
    if (Math.min(...next) > max) return max + 1;
    previous = row;
    row = next;
  }
  return row[b.length];
}

/** Admite una errata desde 5 letras y dos desde 8. La primera letra tiene que coincidir. */
function similar(term: string, word: string): boolean {
  if (term.length < 5 || term[0] !== word[0]) return false;
  const max = term.length < 8 ? 1 : 2;
  // Con la palabra a medio escribir se compara solo su principio.
  return editDistance(term, word, max) <= max || (word.length > term.length && editDistance(term, word.slice(0, term.length), 1) <= 1);
}

type Test = (text: string) => boolean;

/** De la comparación más estricta a la más tolerante. */
function levels(term: string): Test[] {
  const forms = [singular(term), ...(SYNONYMS[term] ?? []), ...(SYNONYMS[singular(term)] ?? [])];
  const heard = sound(singular(term));
  return [
    (text) => text.includes(term),
    (text) => forms.some((f) => text.includes(f)),
    (text) => heard.length > 3 && words(text).some((w) => sound(w).startsWith(heard)),
    (text) => words(text).some((w) => similar(term, w)),
  ];
}
/** Desde este nivel los resultados son parecidos, no exactos. */
const APPROXIMATE = 2;

export interface Search {
  matches: Test;
  /** Alguna palabra no aparece como se ha escrito. */
  approximate: boolean;
  /** Cuánto se ajusta: cuenta más lo que está en el nombre y al principio de una palabra. */
  score: (item: { title: string; searchText: string }) => number;
}

/** Prepara una búsqueda. `texts` son los textos de todo lo que se puede encontrar, ya normalizados. */
export function createSearch(query: string, texts: string[]): Search {
  const all = words(query);
  const useful = all.filter((t) => !STOP_WORDS.has(t));
  let approximate = false;
  const tests = (useful.length ? useful : all).map((term) => {
    const options = levels(term);
    const level = options.findIndex((test) => texts.some(test));
    if (level >= APPROXIMATE) approximate = true;
    return level === -1 ? () => false : options[level];
  });
  return {
    matches: (text) => tests.every((test) => test(text)),
    approximate,
    score: ({ title, searchText }) => {
      const inTitle = words(title);
      const inText = words(searchText);
      return tests.reduce((sum, test, i) => {
        const term = useful[i] ?? all[i];
        if (inTitle.some((w) => w.startsWith(term))) return sum + 3;
        if (test(inTitle.join(" "))) return sum + 2;
        return sum + (inText.some((w) => w.startsWith(term)) ? 1 : 0);
      }, 0);
    },
  };
}

/** Ordena por ajuste a la búsqueda. A igualdad, se conserva el orden que traían. */
export const byRelevance = <T extends { title: string; searchText: string }>(items: T[], search: Search): T[] => {
  const scores = new Map(items.map((i) => [i, search.score(i)]));
  return [...items].sort((a, b) => scores.get(b)! - scores.get(a)!);
};

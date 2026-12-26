/**
 * Sorteo de amigo invisible. Todo ocurre en el navegador de quien lo organiza: el resultado de
 * cada persona va en su enlace, detrás de la almohadilla, que el navegador no envía al servidor.
 */
export const MAX_PEOPLE = 50;
export const MIN_PEOPLE = 3;
const MAX_TEXT = 60;

/** Dos personas que no se pueden regalar entre sí. */
export type Couple = readonly [string, string];

/** Un nombre por línea o separados por comas. Se admite el texto pegado de un chat, con sus viñetas y números. */
export function parseNames(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((n) => n.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT))
    .filter(Boolean);
}

const key = (name: string) => name.toLocaleLowerCase("es");

/** El primer nombre que está dos veces, o null. */
export function repeatedName(names: string[]): string | null {
  const seen = new Set<string>();
  for (const n of names) {
    if (seen.has(key(n))) return n;
    seen.add(key(n));
  }
  return null;
}

/** Entero al azar menor que `max`, sin favorecer a ninguno. */
export function randomBelow(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % max;
}

function shuffled<T>(list: readonly T[], random: (max: number) => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A quién regala cada uno, o null si con esas parejas no hay reparto posible.
 * Primero se baraja hasta dar con uno válido, que hace igual de probables todos los repartos. Si
 * hay tantas parejas que no sale, se busca uno emparejando de uno en uno.
 */
export function draw(names: string[], couples: readonly Couple[] = [], random = randomBelow): [string, string][] | null {
  const banned = new Set(couples.flatMap(([a, b]) => [`${a}\n${b}`, `${b}\n${a}`]));
  const allowed = (a: string, b: string) => a !== b && !banned.has(`${a}\n${b}`);
  for (let i = 0; i < 500; i++) {
    const receivers = shuffled(names, random);
    if (names.every((n, k) => allowed(n, receivers[k]))) return names.map((n, k) => [n, receivers[k]]);
  }
  const giverOf = new Map<string, string>();
  const place = (giver: string, tried: Set<string>): boolean => {
    for (const r of shuffled(names, random)) {
      if (!allowed(giver, r) || tried.has(r)) continue;
      tried.add(r);
      const current = giverOf.get(r);
      if (current === undefined || place(current, tried)) {
        giverOf.set(r, giver);
        return true;
      }
    }
    return false;
  };
  if (!names.every((n) => place(n, new Set()))) return null;
  const receiverOf = new Map([...giverOf].map(([r, g]) => [g, r]));
  return names.map((n) => [n, receiverOf.get(n)!]);
}

/** Lo que lee cada persona al abrir su enlace. */
export interface Slip {
  giver: string;
  receiver: string;
  budget: string;
  /** AAAA-MM-DD, o vacío. */
  date: string;
}

export const SLIP_PATH = "/herramientas/amigo-invisible/papelito";

/** No es un cifrado: solo evita que el nombre se lea de un vistazo en el chat. */
export function slipPath({ giver, receiver, budget, date }: Slip): string {
  const bytes = new TextEncoder().encode(JSON.stringify([giver, receiver, budget, date]));
  return `${SLIP_PATH}#${btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")}`;
}

/** Lee la parte de detrás de la almohadilla. Puede llegar cortada o escrita a mano. */
export function parseSlip(hash: string): Slip | null {
  try {
    const bytes = Uint8Array.from(atob(hash.replace(/^#/, "").replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!Array.isArray(value) || value.length !== 4 || !value.every((v): v is string => typeof v === "string" && v.length <= MAX_TEXT)) return null;
    const [giver, receiver, budget, date] = value;
    return giver && receiver ? { giver, receiver, budget, date: isDay(date) ? date : "" } : null;
  } catch {
    return null;
  }
}

const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text));

/** El sorteo hecho, para no perderlo si el móvil recarga la página al volver de WhatsApp. */
export interface SavedDraw {
  slips: Slip[];
  /** A quién se ha enviado ya. */
  sent: string[];
}

export const DRAW_KEY = "chollista:amigo-invisible";

export function parseDraw(raw: string | null): SavedDraw | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SavedDraw> | null;
    const text = (v: unknown): v is string => typeof v === "string";
    const ok = Array.isArray(value?.slips) && value.slips.length > 0 && value.slips.every((s) => s && text(s.giver) && text(s.receiver) && text(s.budget) && text(s.date));
    return ok ? { slips: value!.slips!, sent: Array.isArray(value!.sent) ? value!.sent.filter(text) : [] } : null;
  } catch {
    return null;
  }
}

/**
 * Cuántos productos nuevos puede añadir cada persona en un día, para que nadie gaste sola el tope del grupo.
 *
 * No se guarda quién es: solo un número de productos junto a un código que se calcula con la clave
 * del servidor y cambia cada día. Vive en la caché y caduca a medianoche. Si la caché falla, sigue
 * valiendo el tope común, que lo pone la base de datos.
 */
import { createHmac } from "node:crypto";
import type { Memory } from "./alerts";
import type { GroupMessage } from "./update";

export const MAX_PER_PERSON = 15;
/** Tiempo sin repetir a la misma persona que hoy no caben más productos. */
const QUIET_SECONDS = 10 * 60;

export interface Allowance {
  /** Productos nuevos que puede añadir todavía. `wanted` son los que trae el mensaje. */
  left(m: GroupMessage, wanted: number): Promise<number>;
  spend(m: GroupMessage, count: number): Promise<void>;
  /** Si hay que explicarle que no caben más. No, si se le acaba de decir: quien envía veinte enlaces seguidos llenaría el grupo de avisos iguales. */
  shouldExplain(m: GroupMessage): Promise<boolean>;
}

const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "medium" });

/** El día de Madrid y los segundos que le quedan. */
export function today(now: Date): { day: string; seconds: number } {
  const [day, time] = madrid.format(now).split(" ");
  const [h, m, s] = time.split(":").map(Number);
  return { day, seconds: 24 * 3600 - (h * 3600 + m * 60 + s) };
}

export function personalAllowance(memory: Memory, secret: string, isAdmin: (chatId: number, userId: number) => Promise<boolean | null>, now = () => new Date()): Allowance {
  const entry = (person: number) => {
    const { day, seconds } = today(now());
    return { key: `persona-${createHmac("sha256", secret).update(`${day}:${person}`).digest("hex").slice(0, 32)}`, seconds };
  };
  const used = async (key: string) => Number(await memory.get(key)) || 0;
  return {
    async left({ chatId, person }, wanted) {
      if (person === null) return Infinity;
      const left = Math.max(0, MAX_PER_PERSON - (await used(entry(person).key)));
      // Solo se pregunta a Telegram si hace falta. Un número negativo es un canal, que no administra nada.
      if (left < wanted && person > 0 && (await isAdmin(chatId, person))) return Infinity;
      return left;
    },
    async spend({ person }, count) {
      if (person === null || count === 0) return;
      const { key, seconds } = entry(person);
      await memory.set(key, (await used(key)) + count, seconds);
    },
    async shouldExplain({ person }) {
      if (person === null) return true;
      const { key, seconds } = entry(person);
      const told = `${key}-avisada`;
      if (await memory.get(told)) return false;
      await memory.set(told, 1, Math.min(QUIET_SECONDS, seconds));
      return true;
    },
  };
}

/**
 * Resumen diario de lo nuevo en los grupos que lo tengan activado en /admin/fuentes. Viene apagado: ver docs/GRUPO.md.
 *
 * Sin precios, descuentos ni plazos: el mensaje se queda en el grupo y no se podrían demostrar después.
 */
import { AFFILIATE_STATEMENT } from "../admin/announcement";
import { site } from "../site";
import { latestProducts, type BotProduct } from "./catalog";
import { listReply } from "./replies";

export interface DueDigest {
  chatId: number;
  /** Se cuenta lo publicado después de esta fecha. */
  since: Date;
}

export interface DigestDeps {
  /** Hora de Madrid, de 0 a 23. */
  hour(): number;
  due(): Promise<DueDigest[]>;
  /** Reserva el envío; false si ya ha salido o se acaba de apagar. */
  claim(chatId: number): Promise<boolean>;
  catalog(): Promise<BotProduct[]>;
  /** Escribe en el grupo. Devuelve el motivo si no se puede. */
  send(chatId: number, text: string): Promise<string | null>;
  log(message: string): Promise<void>;
}

/** Con menos no merece un mensaje: se espera a juntarlos. */
export const MIN_NEW = 3;
const SHOWN = 6;
/** La revisión diaria llega entre las 9 y las 11 de Madrid, según la época. A otra hora, cualquiera que abra su dirección podría despertar al grupo. */
const HOURS = [9, 10, 11];

export function digestText(items: BotProduct[]): string {
  const more = items.length > SHOWN ? `Y ${items.length - SHOWN} más en ${site.url}/favoritos` : null;
  return ["#publicidad", listReply("Lo nuevo en Chollista", items.slice(0, SHOWN).map((p) => ({ name: p.title, slug: p.slug }))), more, `Las fichas llevan enlaces de afiliado. ${AFFILIATE_STATEMENT}`].filter(Boolean).join("\n\n");
}

/** Para enseñar cómo queda antes de activarlo. */
export const sampleDigest = (items: BotProduct[]): string => `Así quedaría el resumen diario en el grupo:\n\n${digestText(latestProducts(items).slice(0, SHOWN))}`;

export async function sendDigests(deps: DigestDeps): Promise<void> {
  if (!HOURS.includes(deps.hour())) return;
  let due: DueDigest[];
  try {
    due = await deps.due();
  } catch (e) {
    // Falta la migración 0012: el resumen no existe todavía.
    if ((e as { code?: string }).code === "42883") return;
    throw e;
  }
  if (due.length === 0) return;
  const items = latestProducts(await deps.catalog());
  for (const { chatId, since } of due) {
    const fresh = items.filter((i) => Date.parse(i.publishedAt) > since.getTime());
    if (fresh.length < MIN_NEW || !(await deps.claim(chatId))) continue;
    const problem = await deps.send(chatId, digestText(fresh));
    if (problem) await deps.log(`El resumen diario no ha salido: ${problem}`);
  }
}

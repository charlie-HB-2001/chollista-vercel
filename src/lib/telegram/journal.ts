/**
 * Anota qué llega al bot y qué contesta, para saber si funciona sin preguntarle a nadie. Se ve en Automatizaciones.
 *
 * No guarda quién escribe, qué dice ni qué busca: solo el tipo de mensaje y la primera línea de la respuesta.
 */
import type { Memory } from "./alerts";
import { COMMANDS, ADMIN_COMMANDS } from "./commands";
import { askedProducts } from "./replies";
import type { GroupMessage, PrivateMessage } from "./update";

/** Notas del chat privado en un día: puede escribir cualquiera. Las de los grupos autorizados no tienen máximo. */
export const MAX_NOTES = 300;
const MAX_LINE = 160;
const KNOWN: string[] = [...COMMANDS, ...ADMIN_COMMANDS].map((c) => c.command);

/** Qué ha llegado; null si es conversación entre personas. Una orden desconocida no se copia: podría ser cualquier texto. */
export function describeReceived(m: GroupMessage | PrivateMessage): string | null {
  const where = m.kind === "private" ? "Ha llegado en privado" : "Ha llegado al grupo";
  const edited = m.kind === "group" && m.edited ? " (mensaje editado)" : "";
  const what = () => {
    if (m.links.length) return m.links.length === 1 ? "un enlace" : `${m.links.length} enlaces`;
    if (m.command) return KNOWN.includes(m.command.name) ? `la orden /${m.command.name}` : "otra orden";
    if (m.kind === "private") return "un texto";
    return m.replyToBot && askedProducts(m.replyToBot).length ? "una respuesta al bot" : null;
  };
  const found = what();
  return found && `${where}: ${found}${edited}`;
}

/** Los productos que esperan un nombre se anotan siempre: de aquí los saca la búsqueda de docs/GRUPO.md. */
export function pendingNames(text: string, shown = ""): string {
  const asins = askedProducts(text);
  return asins.length && (shown.length > MAX_LINE || !askedProducts(shown).length) ? ` (ref. ${asins.join(" ")})` : "";
}

/** Lo que va entre comillas puede ser lo que alguien ha buscado: se tapa. En privado, tampoco se anota por qué producto han preguntado. */
export function describeSent(chatId: number, text: string): string {
  const isPrivate = chatId > 0;
  const first = text.split("\n")[0].replace(/«.*»/, "«…»");
  const line = isPrivate ? first.split(":")[0] : first;
  return `Contestado ${isPrivate ? "en privado" : "en Telegram"}: ${line.length > MAX_LINE ? `${line.slice(0, MAX_LINE)}…` : line}${pendingNames(text, line)}`;
}

const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "medium" });

/** El día de Madrid y los segundos que le quedan. */
export function today(now: Date): { day: string; seconds: number } {
  const [day, time] = madrid.format(now).split(" ");
  const [h, m, s] = time.split(":").map(Number);
  return { day, seconds: 24 * 3600 - (h * 3600 + m * 60 + s) };
}

/** Las que nombran un producto que espera su nombre no cuentan: solo salen de personas de un grupo autorizado, y sin ellas se perdería. */
const isPrivateNote = (note: string) => /^(?:Ha llegado|Contestado) en privado/.test(note) && !/ ?\(ref\. /.test(note);

/** Anota de una vez todo lo de un aviso. Si falla no pasa nada: son solo notas. */
export async function takeNotes(messages: string[], memory: Memory, write: (...messages: string[]) => Promise<void>, now = new Date()): Promise<void> {
  if (messages.length === 0) return;
  const { day, seconds } = today(now);
  const key = `notas-${day}`;
  const count = Number(await memory.get(key)) || 0;
  let left = Math.max(0, MAX_NOTES - count);
  const allowed = messages.filter((m) => !isPrivateNote(m) || left-- > 0);
  if (allowed.length === 0) return;
  const spent = allowed.filter(isPrivateNote).length;
  if (spent) await memory.set(key, count + spent, seconds);
  await write(...allowed).catch(() => {});
}

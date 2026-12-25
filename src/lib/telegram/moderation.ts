/**
 * Corregir desde el grupo lo que ha publicado el bot. Un administrador contesta a su mensaje con
 * «/nombre Freidora de aire» o «/quitar». Solo alcanza a lo que ha añadido el grupo: lo demás, en el panel.
 */
import { commandIn, type CommandDeps } from "./commands";
import { checkName, guessCategory } from "./group-rules";
import { correctedReply, sentPages, type Reply } from "./replies";
import type { BotCommand, GroupMessage } from "./update";

type AdminCommand = "nombre" | "quitar";
const ALIASES: Record<string, AdminCommand> = { nombre: "nombre", renombrar: "nombre", quitar: "quitar", retirar: "quitar" };

export interface Correction {
  slug: string;
  /** null para retirarlo. */
  name: string | null;
  /** null para conservar la que tiene. */
  categoryId: string | null;
}
export interface CorrectionResult {
  outcome: "updated" | "retired" | "not_ours" | "unauthorized";
  name: string | null;
}

export interface ModerationDeps {
  isAdmin(chatId: number, userId: number): Promise<boolean | null>;
  correct(c: Correction): Promise<CorrectionResult>;
  reply: Reply;
  /** La web tiene que enseñar el cambio. */
  onChanged(): void;
}

export const adminCommand = (command: BotCommand | null, deps: Pick<CommandDeps, "username">) => commandIn(ALIASES, command, deps);

const TEXT = {
  notAdmin: "Solo quien administra el grupo puede corregir o quitar productos.",
  cannotCheck: "No he podido comprobar si administras el grupo. Prueba otra vez dentro de un rato.",
  noProduct: "Contesta con esa orden a mi mensaje, el que lleva la ficha del producto.",
  noName: "Escribe el nombre detrás de la orden, por ejemplo: /nombre Botella térmica de acero de 1 litro",
  badName: "Ese nombre no me vale: al menos dos palabras, sin precios, enlaces ni preguntas.",
  topic: "Ese tipo de producto no se publica en Chollista.",
  notOurs: "Ese producto ya no está, o no lo añadió el grupo. Solo se puede cambiar en el panel.",
  notReady: "Esa orden todavía no está activada.",
};

/** Con una lista de productos, el número dice cuál: «/quitar 2», «/nombre 2 Freidora de aire». */
function pickPage(pages: string[], args: string): { slug: string; rest: string } | null {
  if (pages.length === 1) return { slug: pages[0], rest: args.trim() };
  const match = /^\s*(\d{1,2})\b[.)]?\s*([\s\S]*)$/.exec(args);
  const slug = match && pages[Number(match[1]) - 1];
  return slug ? { slug, rest: match[2].trim() } : null;
}

export async function handleCorrection(m: GroupMessage, command: AdminCommand, deps: ModerationDeps): Promise<void> {
  const say = (text: string) => deps.reply(m, text, { noPreview: true });
  const admin = m.sender === "anonymous" || (m.sender !== null && (await deps.isAdmin(m.chatId, m.sender)));
  if (!admin) return say(admin === null ? TEXT.cannotCheck : TEXT.notAdmin);

  const pages = m.replyToBot ? sentPages(m.replyToBot) : [];
  if (pages.length === 0) return say(TEXT.noProduct);
  const picked = pickPage(pages, m.command?.args ?? "");
  if (!picked) return say(`Ese mensaje lleva ${pages.length} productos. Di cuál con su número, por ejemplo: ${command === "quitar" ? "/quitar 2" : "/nombre 2 Botella térmica de acero"}`);

  let name: string | null = null;
  if (command === "nombre") {
    if (!picked.rest) return say(TEXT.noName);
    const check = checkName(picked.rest);
    if (!check.ok) return say(check.reason === "topic" ? TEXT.topic : TEXT.badName);
    name = check.name;
  }
  const category = name && guessCategory(name);

  let result: CorrectionResult;
  try {
    result = await deps.correct({ slug: picked.slug, name, categoryId: category && category !== "otros" ? category : null });
  } catch (e) {
    // Falta la migración 0008: repetir el aviso no lo arregla.
    if ((e as { code?: string }).code === "42883") return say(TEXT.notReady);
    throw e;
  }
  if (result.outcome === "unauthorized") return;
  if (result.outcome === "not_ours") return say(TEXT.notOurs);
  deps.onChanged();
  return say(result.outcome === "retired" ? `Quitado de Chollista: ${result.name}. Para volver a ponerlo, hay que hacerlo en el panel.` : correctedReply(result.name!, picked.slug));
}

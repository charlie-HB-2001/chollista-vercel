/**
 * Corregir desde el grupo lo que ha publicado el bot. Un administrador contesta a su mensaje con
 * «/nombre Freidora de aire», «/categoria cocina» o «/quitar». Solo alcanza a lo que ha añadido el grupo: lo demás, en el panel.
 */
import { categories, categoryById } from "@/data/categories";
import { normalize } from "../format";
import type { CategoryId } from "../types";
import { commandIn, type CommandDeps } from "./commands";
import { checkName, guessCategory } from "./group-rules";
import { correctedReply, sentPages, type Reply } from "./replies";
import type { BotCommand, GroupMessage } from "./update";

type AdminCommand = "nombre" | "categoria" | "quitar";
const ALIASES: Record<string, AdminCommand> = { nombre: "nombre", renombrar: "nombre", categoria: "categoria", quitar: "quitar", retirar: "quitar" };

export interface Correction {
  slug: string;
  /** null para conservar el que tiene. */
  name: string | null;
  /** null para conservar la que tiene. */
  categoryId: CategoryId | null;
  retire: boolean;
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
  noProduct: "Para eso tienes que responder a mi mensaje del producto: mantenlo pulsado, toca «Responder» y escríbelo ahí.",
  noName: "Escribe el nombre detrás, por ejemplo: /nombre Botella térmica de acero de 1 litro",
  noCategory: `Escribe la categoría detrás, por ejemplo: /categoria cocina. Hay: ${categories.map((c) => c.name).join(", ")}.`,
  badName: "Ese nombre no me vale. Escribe solo el del producto, sin precio ni enlaces, por ejemplo: /nombre Botella térmica de acero de 1 litro",
  topic: "Ese tipo de producto no lo publicamos en Chollista.",
  notOurs: "Ese producto ya no está, o no se añadió desde el grupo. Solo se puede cambiar en el panel de la web.",
  notReady: "Eso todavía no está activado.",
};

/** Admite el nombre entero o una parte que solo tenga una: «hogar», «niños». */
function findCategory(raw: string): CategoryId | null {
  const text = normalize(raw.trim());
  const exact = categories.find((c) => c.id === text || normalize(c.name) === text);
  const partial = text.length < 4 ? [] : categories.filter((c) => normalize(c.name).includes(text));
  return exact?.id ?? (partial.length === 1 ? partial[0].id : null);
}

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
  if (!picked) return say(`Ese mensaje lleva ${pages.length} productos. Di cuál con su número, por ejemplo: ${{ quitar: "/quitar 2", nombre: "/nombre 2 Botella térmica de acero", categoria: "/categoria 2 cocina" }[command]}`);

  const change: Correction = { slug: picked.slug, name: null, categoryId: null, retire: command === "quitar" };
  if (command === "nombre") {
    if (!picked.rest) return say(TEXT.noName);
    const check = checkName(picked.rest);
    if (!check.ok) return say(check.reason === "topic" ? TEXT.topic : TEXT.badName);
    change.name = check.name;
    const guess = guessCategory(check.name);
    if (guess !== "otros") change.categoryId = guess;
  }
  if (command === "categoria") {
    change.categoryId = findCategory(picked.rest);
    if (!change.categoryId) return say(TEXT.noCategory);
  }

  let result: CorrectionResult;
  try {
    result = await deps.correct(change);
  } catch (e) {
    // Falta la migración 0008: repetir el aviso no lo arregla.
    if ((e as { code?: string }).code === "42883") return say(TEXT.notReady);
    throw e;
  }
  if (result.outcome === "unauthorized") return;
  if (result.outcome === "not_ours") return say(TEXT.notOurs);
  deps.onChanged();
  if (command === "categoria") return say(`${result.name} está ahora en «${categoryById[change.categoryId!].name}».`);
  return say(result.outcome === "retired" ? `Quitado de Chollista: ${result.name}. Para volver a ponerlo, usa el panel de la web.` : correctedReply(result.name!, picked.slug));
}

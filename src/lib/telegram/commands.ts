/**
 * Consultas al bot: órdenes en un grupo autorizado y cualquier mensaje en su chat privado.
 * Solo leen el catálogo público. No se guarda quién pregunta ni qué busca.
 */
import { readLink } from "./amazon-link";
import { activeDeals, latestProducts, searchProducts, type BotProduct } from "./catalog";
import { AFFILIATE_SEVERAL, listReply, productReply, type Reply, type ReplyTarget } from "./replies";
import { isAmazonHost, isShortLink, looksLikeAmazon } from "./short-links";
import type { BotCommand, PrivateMessage } from "./update";
import { normalize } from "../format";
import { site } from "../site";

/** Un saludo suelto, sin tildes ni mayúsculas. Con algo más detrás, se busca. */
const GREETING = /^[^a-z0-9]*(?:(?:hola|hey|ayuda|gracias|buen[oa]s|muy|dias?|tardes|noches|que tal)[^a-z0-9]*)+$/;
const SHOWN = 5;
const MAX_QUERY = 100;

/** Las que enseña Telegram al escribir «/». Se registran al conectar el bot. */
export const COMMANDS = [
  { command: "buscar", description: "Buscar un producto en Chollista" },
  { command: "chollos", description: "Ver los chollos activos" },
  { command: "ultimos", description: "Ver los últimos productos añadidos" },
  { command: "ayuda", description: "Cómo funciona el bot" },
] as const;

/** Las que solo valen para quien administra el grupo. Las atiende moderation.ts. */
export const ADMIN_COMMANDS = [
  { command: "nombre", description: "Corregir el nombre de un producto (administradores)" },
  { command: "categoria", description: "Cambiar la categoría de un producto (administradores)" },
  { command: "quitar", description: "Quitar un producto de la web (administradores)" },
] as const;

type Known = (typeof COMMANDS)[number]["command"];
const ALIASES: Record<string, Known> = { buscar: "buscar", busca: "buscar", chollos: "chollos", chollo: "chollos", ofertas: "chollos", ultimos: "ultimos", ultimo: "ultimos", nuevos: "ultimos", ayuda: "ayuda", help: "ayuda", start: "ayuda" };

export interface CommandDeps {
  catalog(): Promise<BotProduct[]>;
  /** Nombre del bot, sin la @; null si no se sabe. Solo se pide cuando la orden nombra a uno. */
  username(): Promise<string | null>;
  reply: Reply;
}

/** Orden de este bot que lleva el mensaje; null si es de otro o no se conoce. */
export async function commandIn<T extends string>(aliases: Record<string, T>, command: BotCommand | null, deps: Pick<CommandDeps, "username">): Promise<T | null> {
  const known = command && Object.hasOwn(aliases, command.name) ? aliases[command.name] : null;
  if (!known || !command?.bot) return known;
  return (await deps.username())?.toLowerCase() === command.bot.toLowerCase() ? known : null;
}
export const knownCommand = (command: BotCommand | null, deps: Pick<CommandDeps, "username">) => commandIn(ALIASES, command, deps);

const HELP_GROUP = `Envía aquí el enlace de un producto de Amazon España y lo añado a Chollista. Puedes poner hasta 10 en el mismo mensaje y 15 nuevos al día, con enlaces largos o cortos.

/buscar cafetera: busca en lo que ya tenemos
/chollos: los chollos activos
/ultimos: lo último que se ha añadido

Quien administra el grupo puede contestar a la ficha de un producto con «/nombre» y el nombre correcto, con «/categoria» y la suya, o con /quitar.

La web: ${site.url}`;

const HELP_PRIVATE = `Hola. Escribe qué producto buscas, por ejemplo «cafetera», y te digo si está en Chollista.

/chollos: los chollos activos
/ultimos: lo último que se ha añadido

Para añadir un producto, envía su enlace en nuestro grupo: en este chat solo puedo buscar.

La web: ${site.url}`;

const NO_CATALOG = "Ahora mismo no puedo consultar el catálogo. Prueba dentro de un rato.";

type Answer = { text: string; preview?: boolean };

function searchAnswer(items: BotProduct[], raw: string, inGroup: boolean): Answer {
  const query = raw.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY);
  if (!/[\p{L}\p{N}]/u.test(query)) return { text: "Escribe qué buscas detrás de la orden, por ejemplo: /buscar cafetera" };
  const { found, approximate } = searchProducts(items, query);
  if (found.length === 0) return { text: `No tenemos nada con «${query}». ${inGroup ? "Si lo encuentras en Amazon España, envía aquí su enlace y lo añado." : "Si lo encuentras en Amazon España, envía su enlace en nuestro grupo y lo añado."}` };
  const title = approximate ? `No hay nada con «${query}» tal cual. Lo más parecido` : `Para «${query}» tenemos`;
  const more = found.length > SHOWN ? `Hay ${found.length - SHOWN} más: ${site.url}/favoritos?q=${encodeURIComponent(query)}` : null;
  return { text: [listReply(title, found.slice(0, SHOWN).map((p) => ({ name: p.title, slug: p.slug }))), more, AFFILIATE_SEVERAL].filter(Boolean).join("\n\n") };
}

const latestAnswer = (items: BotProduct[]): Answer => ({
  text: [listReply("Lo último en Chollista", latestProducts(items).slice(0, SHOWN).map((p) => ({ name: p.title, slug: p.slug }))), AFFILIATE_SEVERAL].join("\n\n"),
});

/** Sin precios: el mensaje se queda en el chat y el precio cambia. */
function dealsAnswer(items: BotProduct[]): Answer {
  const deals = activeDeals(items);
  if (deals.length === 0) return { text: "Ahora mismo no hay ningún chollo activo. Con /ultimos ves lo último que hemos añadido." };
  const more = deals.length > SHOWN ? `Hay ${deals.length - SHOWN} más: ${site.url}/chollos` : null;
  return { text: [listReply("Chollos activos", deals.slice(0, SHOWN).map((p) => ({ name: p.title, slug: p.slug }))), more, "Los precios cambian: comprueba el de Amazon antes de comprar.", AFFILIATE_SEVERAL].filter(Boolean).join("\n\n") };
}

/** En privado no se añade nada, porque no hay un grupo que lo autorice. Si el producto ya está, se enseña. */
async function linkAnswer(link: string, deps: CommandDeps): Promise<Answer> {
  const read = await readLink(link);
  const item = read.ok ? (await deps.catalog()).find((p) => p.asin === read.asin) : null;
  if (item) return { text: productReply(false, item.title, item.slug), preview: true };
  return { text: read.ok ? "Ese producto todavía no está en Chollista. Envía el enlace en nuestro grupo y lo añado." : "Ese enlace no lleva a un producto de Amazon España. Prueba con el de su ficha en amazon.es, o escribe qué buscas." };
}

/** Un fallo al consultar no se devuelve a Telegram: repetiría la pregunta durante horas. */
async function answer(to: ReplyTarget, deps: CommandDeps, build: () => Answer | Promise<Answer>): Promise<void> {
  let result: Answer;
  try {
    result = await build();
  } catch (e) {
    console.error(`[telegram] No se ha podido consultar el catálogo: ${e instanceof Error ? e.message : "error desconocido"}`);
    result = { text: NO_CATALOG };
  }
  await deps.reply(to, result.text, result.preview ? {} : { noPreview: true });
}

const commandAnswer = (command: Known, args: string, inGroup: boolean, deps: CommandDeps) => async (): Promise<Answer> => {
  if (command === "ayuda") return { text: inGroup ? HELP_GROUP : HELP_PRIVATE };
  const items = await deps.catalog();
  if (command === "chollos") return dealsAnswer(items);
  return command === "ultimos" ? latestAnswer(items) : searchAnswer(items, args, inGroup);
};

export const handleGroupCommand = (to: ReplyTarget, command: Known, args: string, deps: CommandDeps) => answer(to, deps, commandAnswer(command, args, true, deps));

export async function handlePrivateMessage(m: PrivateMessage, deps: CommandDeps): Promise<void> {
  const link = m.links.find((l) => isAmazonHost(l) || isShortLink(l) || looksLikeAmazon(l));
  if (link) return answer(m, deps, () => linkAnswer(link, deps));
  if (m.command) {
    const known = await knownCommand(m.command, deps);
    return answer(m, deps, commandAnswer(known ?? "ayuda", m.command.args, false, deps));
  }
  // Una foto, un sticker o un saludo: se explica para qué sirve.
  if (!/[\p{L}\p{N}]/u.test(m.text) || GREETING.test(normalize(m.text))) return answer(m, deps, () => ({ text: HELP_PRIVATE }));
  return answer(m, deps, commandAnswer("buscar", m.text, false, deps));
}

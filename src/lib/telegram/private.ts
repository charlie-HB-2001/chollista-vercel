/**
 * Enlaces enviados al bot en su chat privado. Si quien escribe está en un grupo autorizado, se añaden como si los
 * enviara allí, con las mismas normas, y se contesta en privado. No se guarda quién es.
 */
import { handleGroupMessage, type GroupDeps } from "./group";
import type { PrivateMessage } from "./update";

export interface PrivateDeps extends GroupDeps {
  /** Grupos autorizados. */
  groups(): Promise<number[]>;
  /** Si una persona está en el grupo; null si Telegram no lo dice. */
  isMember(chatId: number, userId: number): Promise<boolean | null>;
}

/** false si no le toca: la persona no está en ningún grupo autorizado, o el enlace no es de una tienda con la que trabajamos. */
export async function addFromPrivate(m: PrivateMessage, deps: PrivateDeps): Promise<boolean> {
  if (m.links.length === 0) return false;
  let group: number | null = null;
  for (const id of await deps.groups()) {
    if (await deps.isMember(id, m.chatId)) {
      group = id;
      break;
    }
  }
  if (group === null) return false;

  // Un aviso repetido por Telegram no se contesta otra vez, pero sí se ha atendido.
  let handled = false;
  const attend = <A extends unknown[], R>(action: (...args: A) => R) => (...args: A): R => {
    handled = true;
    return action(...args);
  };
  await handleGroupMessage(
    { ...m, kind: "group", chatId: group, replyToBot: null, command: null, sender: null, edited: false },
    {
      ...deps,
      publish: attend(deps.publish),
      offers: deps.offers && { read: deps.offers.read, publish: attend(deps.offers.publish) },
      reply: attend((_, text, options) => deps.reply(m, text, options)),
    },
  );
  return handled;
}

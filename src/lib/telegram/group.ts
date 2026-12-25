/**
 * Mensajes de un grupo: si alguien envía un enlace de Amazon, el producto se publica y
 * el bot contesta con su ficha en Chollista. No pasa por revisión: ver docs/GRUPO.md.
 *
 * No se guarda quién escribe ni qué dice. Lo que no lleva un enlace de Amazon se descarta sin mirar.
 */
import { slugify } from "../admin/forms";
import { parseAmazonUrl } from "../catalog/validators";
import { productPath, site } from "../site";
import { checkName, guessCategory, nameInUrl } from "./group-rules";
import { isShortLink, resolveShortUrl } from "./short-links";
import type { GroupMessage } from "./update";

export type GroupOutcome = "published" | "existing" | "needs_name" | "blocked" | "limit" | "duplicate" | "unauthorized";
export interface GroupProduct {
  asin: string;
  /** null si no se conoce un nombre que se pueda publicar. */
  name: string | null;
  slug: string | null;
  categoryId: string;
}

export interface GroupDeps {
  active(chatId: number): Promise<boolean>;
  publish(m: GroupMessage, p: GroupProduct): Promise<{ outcome: GroupOutcome; slug: string | null; name: string | null }>;
  /** Contesta al mensaje. `ask` abre en Telegram el cuadro para responder. */
  reply(m: GroupMessage, text: string, ask?: boolean): Promise<void>;
  /** Hay un producto nuevo: la web tiene que enseñarlo antes de enviar su enlace. */
  onPublished(): void;
}

const REF = /\(ref\. ([A-Z0-9]{10})\)\s*$/;
const askName = (asin: string) => `¿Qué producto es? Responde a este mensaje con su nombre, por ejemplo «Botella térmica de acero de 1 litro», y lo añado a Chollista. (ref. ${asin})`;
const badName = (asin: string) => `Ese nombre no me vale. Responde a este mensaje solo con el nombre del producto: al menos dos palabras, sin precios, enlaces ni preguntas. (ref. ${asin})`;

const TEXT = {
  topic: "Ese tipo de producto no se publica en Chollista.",
  blocked: "Ese producto no está disponible en Chollista.",
  limit: "Hoy ya hemos añadido muchos productos. Prueba mañana.",
  unknown: "No reconozco ese enlace. Envía el de la ficha de un producto de Amazon España (amazon.es).",
  several: "Envía los productos de uno en uno, cada enlace en su mensaje.",
};

const isAmazonHost = (link: string) => URL.canParse(link) && /(^|\.)amazon\.[a-z.]{2,6}$/.test(new URL(link).hostname);
/** bit.ly sirve para cualquier web: solo interesa si acaba en Amazon. */
const isGenericShort = (link: string) => new URL(link).hostname === "bit.ly";

export async function handleGroupMessage(m: GroupMessage, deps: GroupDeps): Promise<void> {
  const links = m.links.filter((l) => isAmazonHost(l) || isShortLink(l));
  const askedFor = links.length === 0 && m.replyToBot ? REF.exec(m.replyToBot)?.[1] : undefined;
  if (links.length === 0 && !askedFor) return;
  if (!(await deps.active(m.chatId))) return;

  let asin: string;
  let raw: string | null;
  if (askedFor) {
    asin = askedFor;
    raw = m.text;
  } else {
    const urls = await Promise.all(links.slice(0, 5).map((l) => (isShortLink(l) ? resolveShortUrl(l) : l)));
    const found = urls.flatMap((u) => {
      const parsed = u ? parseAmazonUrl(u) : null;
      return parsed?.ok ? [parsed.value] : [];
    });
    if (found.length === 0) {
      if (!links.every((l) => isShortLink(l) && isGenericShort(l))) await deps.reply(m, TEXT.unknown);
      return;
    }
    if (new Set(found.map((f) => f.asin)).size > 1) return deps.reply(m, TEXT.several);
    asin = found[0].asin;
    raw = found.map((f) => nameInUrl(f.sourceUrl)).find((n) => n !== null) ?? null;
  }

  const check = raw === null ? null : checkName(raw);
  if (check && !check.ok && check.reason === "topic") return deps.reply(m, TEXT.topic);
  const name = check?.ok ? check.name : null;
  const slug = name && `${slugify(name).slice(0, 60).replace(/-+$/, "")}-${asin.toLowerCase()}`;
  const result = await deps.publish(m, { asin, name, slug, categoryId: name ? guessCategory(name) : "otros" });

  switch (result.outcome) {
    case "published":
    case "existing":
      if (result.outcome === "published") deps.onPublished();
      return deps.reply(
        m,
        `${result.outcome === "published" ? "Ya está en Chollista" : "Lo tenemos en Chollista"}: ${result.name}\n${site.url}${productPath({ slug: result.slug! })}\n\nEl botón de la ficha lleva a Amazon con nuestro enlace de afiliado: si compras, recibimos una comisión y tú pagas lo mismo.`,
      );
    case "needs_name":
      return deps.reply(m, askedFor ? badName(asin) : askName(asin), true);
    case "blocked":
      return deps.reply(m, TEXT.blocked);
    case "limit":
      return deps.reply(m, TEXT.limit);
  }
}

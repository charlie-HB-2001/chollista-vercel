/** Un mensaje con varios productos para pegarlo en un grupo o en un canal. Con pruebas en tests/group-message.test.ts. */
import { formatDateTime } from "../format";
import { productPath, site } from "../site";

/** Con nombres largos y la dirección real de la web, 20 no cabían en Telegram. */
export const MAX_MESSAGE_ITEMS = 15;
/** Lo que admite Telegram en un mensaje. */
export const TELEGRAM_LIMIT = 4096;

export interface MessageItem {
  name: string;
  slug: string;
  validUntil?: string | null;
}

/** Los enlaces van a las fichas de la web, no a Amazon. Sin precios: Amazon solo permite enseñar los de su API. */
export function groupMessage(title: string, items: MessageItem[]): string {
  return [
    title,
    ...items.map((x) => [`• ${x.name}`, x.validUntil && `Hasta el ${formatDateTime(x.validUntil)}`, `${site.url}${productPath(x)}`].filter(Boolean).join("\n")),
    "Contiene enlaces de afiliado. El precio y la disponibilidad pueden cambiar. #publicidad",
  ].join("\n\n");
}

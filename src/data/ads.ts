import { isReyesSeason, REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { formatDay } from "@/lib/format";

/**
 * Lo que sale en el hueco de anuncios. Reglas y pasos en docs/PUBLICIDAD.md.
 * Son textos fijos de esta web: ni programas de terceros, ni cookies, ni recuento de quién los ve.
 */
interface AdText {
  id: string;
  title: string;
  text: string;
  /** Texto del enlace. */
  cta: string;
}

/** Promoción de una página propia. */
export interface OwnAd extends AdText {
  kind: "own";
  href: `/${string}`;
  /** Si no se pone, vale todo el año. */
  season?: (now: number) => boolean;
  /** Páginas que ya enlazan a lo mismo. */
  except?: string[];
}

/** Anuncio de otra empresa: siempre dice de quién es y tiene principio y fin. */
export interface PaidAd extends AdText {
  kind: "paid";
  advertiser: string;
  href: `https://${string}`;
  /** Primer y último día que sale, en Madrid: «2027-02-01». */
  from: string;
  until: string;
}

export type Ad = OwnAd | PaidAd;

/** Por orden: sale el primero que esté en fecha. Los de pago van delante. */
export const ads: Ad[] = [
  { kind: "own", id: "reyes", title: REYES_TITLE, text: "Regalos de nuestro catálogo, ordenados según para quién son.", cta: "Ver las ideas", href: REYES_PATH, season: isReyesSeason, except: ["/", "/guias"] },
  { kind: "own", id: "descuento-real", title: "¿Ese descuento es de verdad?", text: "Qué dice la ley sobre los precios tachados y qué puedes hacer si no cuadran.", cta: "Leer la guía", href: "/guias/descuento-real" },
];

/** La variable ADS_ENABLED con el valor «no» quita el hueco de toda la web. */
export const adsEnabled = () => process.env.ADS_ENABLED?.trim().toLowerCase() !== "no";

/** El anuncio que toca, o null si no hay ninguno. Una página no se anuncia a sí misma. */
export function pickAd(now: number, path: string, list: Ad[] = ads): Ad | null {
  const day = formatDay(now);
  const current = (ad: Ad) => (ad.kind === "paid" ? ad.from <= day && day <= ad.until : (ad.season?.(now) ?? true) && ad.href !== path && !ad.except?.includes(path));
  return list.find(current) ?? null;
}

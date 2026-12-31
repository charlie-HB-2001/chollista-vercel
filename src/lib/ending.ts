import { formatDate } from "./format";

const DAY = 24 * 60 * 60 * 1000;
const madridDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
const madridTime = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export interface Ending {
  text: string;
  state: "later" | "soon" | "ended";
}

export function isExpired(deal: { validUntil: string | null }, now: number): boolean {
  return deal.validUntil !== null && Date.parse(deal.validUntil) <= now;
}

/** Días que sigue en Chollos una oferta sin fecha de fin y sin precio comprobado en Amazon. */
export const MAX_UNCHECKED_DAYS = 7;

/** Lleva demasiado publicada sin que nadie haya confirmado que sigue en pie. Su ficha no se pierde. */
export function isOutdated(deal: { publishedAt: string; validUntil: string | null; pricing: { verifiedAt: string | null } }, now: number): boolean {
  if (deal.validUntil !== null || (deal.pricing.verifiedAt && now - Date.parse(deal.pricing.verifiedAt) < DAY)) return false;
  return now - Date.parse(deal.publishedAt) >= MAX_UNCHECKED_DAYS * DAY;
}

/** Cuándo termina un chollo, en hora de Madrid. Con `now` nulo (HTML del servidor) se da solo la fecha. */
export function dealEnding(validUntil: string, now: number | null): Ending {
  const end = Date.parse(validUntil);
  if (now !== null) {
    if (end <= now) return { text: "Oferta terminada", state: "ended" };
    const day = madridDay.format(end);
    if (day === madridDay.format(now)) return { text: `Termina hoy a las ${madridTime.format(end)}`, state: "soon" };
    // Un día más de calendario: sumar 24 horas falla cuando cambia la hora.
    const tomorrow = new Date(`${madridDay.format(now)}T12:00:00Z`).getTime() + DAY;
    if (day === madridDay.format(tomorrow)) return { text: `Termina mañana a las ${madridTime.format(end)}`, state: "soon" };
  }
  return { text: `Hasta el ${formatDate(validUntil)}`, state: "later" };
}

/** Días de calendario entre dos momentos, en Madrid. */
const daysBetween = (from: number, to: number) => Math.round((Date.parse(madridDay.format(to)) - Date.parse(madridDay.format(from))) / DAY);
const days = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

/** Los días que le quedan a un chollo o, si no se sabe cuándo termina, los que lleva publicado. */
export function dealDays({ publishedAt, validUntil }: { publishedAt: string; validUntil: string | null }, now: number): { value: string; note: string } {
  if (validUntil !== null) {
    if (Date.parse(validUntil) <= now) return { value: "Oferta terminada", note: "" };
    const left = daysBetween(now, Date.parse(validUntil));
    return left === 0 ? { value: "Termina hoy", note: "" } : { value: days(left), note: "para que termine" };
  }
  const since = Math.max(0, daysBetween(Date.parse(publishedAt), now));
  return since === 0 ? { value: "Publicado hoy", note: "" } : { value: days(since), note: "desde que se publicó" };
}

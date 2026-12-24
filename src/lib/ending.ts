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

/** Días naturales en hora de Madrid, para «lo que ha entrado hoy». Funciones puras, con pruebas en tests/period.test.ts. */
import { fromLocalInput } from "./forms";

export type Period = "hoy" | "ayer" | "semana";

export const periods: { value: Period; label: string }[] = [
  { value: "hoy", label: "Hoy" },
  { value: "ayer", label: "Ayer" },
  { value: "semana", label: "Últimos 7 días" },
];
export const isPeriod = (value: string): value is Period => periods.some((p) => p.value === value);

const madridDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });

/** Las 0:00 de hace unos días. */
function midnight(now: number, daysAgo: number): string {
  const day = new Date(`${madridDay.format(now)}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - daysAgo);
  const start = fromLocalInput(`${day.toISOString().slice(0, 10)}T00:00`);
  if (!start.ok) throw new Error(start.error); // en Madrid la hora cambia de madrugada, nunca a las 0:00
  return start.value;
}

/** Desde cuándo y hasta cuándo, sin incluir el final. */
export function periodRange(period: Period, now: number): { from: string; to: string } {
  const tomorrow = midnight(now, -1);
  if (period === "hoy") return { from: midnight(now, 0), to: tomorrow };
  if (period === "ayer") return { from: midnight(now, 1), to: midnight(now, 0) };
  return { from: midnight(now, 6), to: tomorrow };
}

/** `iso` llega de la base de datos con otro formato, así que se comparan momentos y no textos. */
export function inPeriod(iso: string, period: Period, now: number): boolean {
  const { from, to } = periodRange(period, now);
  const time = Date.parse(iso);
  return time >= Date.parse(from) && time < Date.parse(to);
}

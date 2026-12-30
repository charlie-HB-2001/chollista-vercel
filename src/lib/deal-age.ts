import { formatDay } from "./format";

const DAY = 24 * 60 * 60 * 1000;

/** Días de calendario, en Madrid, desde que se publicó un chollo. */
export function daysSince(iso: string, now: number): number {
  return Math.max(0, Math.round((Date.parse(formatDay(now)) - Date.parse(formatDay(Date.parse(iso)))) / DAY));
}

/** Días de calendario, en Madrid, hasta que termina un chollo. */
export const daysLeft = (validUntil: string, now: number) => daysSince(new Date(now).toISOString(), Date.parse(validUntil));

export const daysText = (days: number) => (days === 0 ? "Hoy" : days === 1 ? "1 día" : `${days} días`);
export const agoText = (days: number) => (days === 0 ? "hoy" : days === 1 ? "ayer" : `hace ${days} días`);

/** Parte del plazo de un chollo que ya ha pasado, de 0 a 1. */
export function elapsed(publishedAt: string, validUntil: string, now: number): number {
  const start = Date.parse(publishedAt);
  const total = Date.parse(validUntil) - start;
  return total <= 0 ? 1 : Math.min(1, Math.max(0, (now - start) / total));
}

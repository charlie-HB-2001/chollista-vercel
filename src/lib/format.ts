const TZ = "Europe/Madrid";

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
export const formatPrice = (n: number) => eur.format(n);

const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const longDateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso)).replace(".", "");
export const formatLongDate = (iso: string) => longDateFmt.format(new Date(iso));

const dateTimeFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });
/** p. ej. «21 dic 2026, 20:45» (hora de Madrid). */
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso)).replace(".", "");

const intFmt = new Intl.NumberFormat("es-ES");
export const formatInt = (n: number) => intFmt.format(n);

/** Normaliza texto para búsquedas: minúsculas y sin tildes. */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const monthDayFmt = new Intl.DateTimeFormat("en-CA", { month: "2-digit", day: "2-digit", timeZone: TZ });
/** Mes y día en Madrid, como «01-06», para comparar temporadas que se repiten cada año. */
export const formatMonthDay = (time: number) => monthDayFmt.format(time);

const dayFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ });
/** Día en Madrid, como «2027-01-06», para comparar fechas. */
export const formatDay = (time: number) => dayFmt.format(time);

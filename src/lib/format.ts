const TZ = "Europe/Madrid";

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
export const formatPrice = (n: number) => eur.format(n);

const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const longDateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso)).replace(".", "");
export const formatLongDate = (iso: string) => longDateFmt.format(new Date(iso));

const intFmt = new Intl.NumberFormat("es-ES");
export const formatInt = (n: number) => intFmt.format(n);

/** Normaliza texto para búsquedas: minúsculas y sin tildes. */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

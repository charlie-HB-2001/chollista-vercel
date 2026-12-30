/**
 * Lo que la portada no puede saber por sí sola. Vacío, cada tarjeta enseña lo más parecido que haya de verdad (src/lib/hero.ts).
 * Nada de esto se inventa: se rellena solo con datos comprobados.
 */
export interface HeroCoupon {
  code: string;
  /** Qué descuenta, p. ej. «−20 % extra en tecnología». */
  title: string;
  /** Condiciones, en una línea. */
  text: string;
  /** ISO 8601. Pasada esta fecha deja de salir. */
  validUntil: string | null;
}

export interface HeroPicks {
  /** Chollo cuyo precio actual es el más bajo que ha tenido, comprobado a mano. Amazon no permite enseñar un historial propio de sus precios. */
  historicLowDealId: string | null;
  coupon: HeroCoupon | null;
  /** Chollo más votado y sus votos. La web todavía no recoge votos. */
  topVoted: { dealId: string; votes: number } | null;
}

export const heroPicks: HeroPicks = { historicLowDealId: null, coupon: null, topVoted: null };

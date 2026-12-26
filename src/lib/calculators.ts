/** Número escrito a la española: «1.500», «12,99». También admite «12.99», que es lo que dan algunos teclados. */
export function parseNumber(text: string): number | null {
  const clean = text.replace(/[\s€]/g, "");
  const thousands = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(clean);
  const plain = (thousands ? clean.replaceAll(".", "") : clean).replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}

export interface Pack {
  name: string;
  price: string;
  units: string;
}

export interface PackResult {
  name: string;
  perUnit: number;
  /** Cuánto más caro es que el mejor, en %. */
  extra: number;
}

/** Precio por unidad de los envases que están completos, del más barato al más caro. */
export function comparePacks(packs: Pack[]): PackResult[] {
  const results = packs.flatMap(({ name, price, units }) => {
    const [p, u] = [parseNumber(price), parseNumber(units)];
    return p && u ? [{ name, perUnit: p / u }] : [];
  });
  const best = Math.min(...results.map((r) => r.perUnit));
  return results.map((r) => ({ ...r, extra: (r.perUnit / best - 1) * 100 })).sort((a, b) => a.perUnit - b.perUnit);
}

export interface Consumption {
  /** kWh en 30 días y en 365. */
  month: number;
  year: number;
}

export function consumption(watts: string, hoursPerDay: string): Consumption | null {
  const [w, h] = [parseNumber(watts), parseNumber(hoursPerDay)];
  if (!w || !h || h > 24) return null;
  const day = (w / 1000) * h;
  return { month: day * 30, year: day * 365 };
}

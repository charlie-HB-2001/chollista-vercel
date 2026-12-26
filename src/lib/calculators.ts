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

/** Precio por unidad de los envases que están completos, del más barato al más caro. Con `factor` 1.000, de gramos a kilos. */
export function comparePacks(packs: Pack[], factor = 1): PackResult[] {
  const results = packs.flatMap(({ name, price, units }) => {
    const [p, u] = [parseNumber(price), parseNumber(units)];
    return p && u ? [{ name, perUnit: (p / u) * factor }] : [];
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

/** Lo que gasta un aparato, según el dato que se conozca de él. */
export type Usage =
  | { kind: "power"; watts: string; hours: string }
  /** Etiqueta energética de lavadoras y lavavajillas. */
  | { kind: "cycles"; per100: string; perWeek: string }
  /** Etiqueta energética de frigoríficos y congeladores. */
  | { kind: "year"; perYear: string };

export function usage(u: Usage): Consumption | null {
  if (u.kind === "power") return consumption(u.watts, u.hours);
  if (u.kind === "cycles") {
    const [kwh, times] = [parseNumber(u.per100), parseNumber(u.perWeek)];
    if (!kwh || !times) return null;
    const day = ((kwh / 100) * times) / 7;
    return { month: day * 30, year: day * 365 };
  }
  const year = parseNumber(u.perYear);
  return year ? { month: (year / 365) * 30, year } : null;
}

/** Vatios de calefacción por m² con el techo a 2,5 m (Repsol). */
export const heatingPerM2 = { bueno: [60, 80], medio: [100, 100], malo: [120, 150] } as const;
export type Insulation = keyof typeof heatingPerM2;

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** Potencia de calefacción, en vatios: la mínima y la máxima de su tramo. */
export function heatingPower(area: string, height: string, insulation: Insulation): [number, number] | null {
  const [m2, h] = [parseNumber(area), parseNumber(height)];
  if (!m2 || !h) return null;
  const [low, high] = heatingPerM2[insulation].map((w) => roundTo((w * m2 * h) / 2.5, 50));
  return [low, high];
}

/** Correcciones de la OCU según cuánto sol recibe la habitación. */
export const sunFactor = { sombra: 0.9, normal: 1, "este-oeste": 1.1, sur: 1.15 } as const;
export type Sun = keyof typeof sunFactor;

const BTU_PER_WATT = 3.412;

export interface Cooling {
  watts: number;
  frigorias: number;
  btu: number;
}

/** Potencia de frío con la fórmula de la OCU: 45 W por metro cúbico y sus correcciones. */
export function coolingPower(area: string, height: string, sun: Sun, people: number, kitchen: boolean): Cooling | null {
  const [m2, h] = [parseNumber(area), parseNumber(height)];
  if (!m2 || !h) return null;
  const extra = (Math.max(0, people - 2) * 600 + (kitchen ? 4000 : 0)) / BTU_PER_WATT;
  const watts = 45 * m2 * h * sunFactor[sun] + extra;
  return { watts: roundTo(watts, 50), frigorias: roundTo(watts * 0.86, 50), btu: roundTo(watts * BTU_PER_WATT, 100) };
}

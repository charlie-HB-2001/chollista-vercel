import { discountPercent } from "@/lib/verification";
import type { DealPricing, PriceRecord } from "@/lib/types";
import data from "./prices.json";

/** Historial interno de precios observados. La web muestra solo el más reciente de cada chollo. */
export const prices = data as PriceRecord[];

/** Convierte un registro en el precio de un chollo. Sin verificar no se calcula descuento. */
export function pricingFromRecord(r: PriceRecord): DealPricing {
  return {
    currency: r.currency,
    price: r.price,
    previousPrice: r.previousPrice,
    discountPercent: r.verifiedAt ? discountPercent(r.price, r.previousPrice) : null,
    source: r.source,
    observedAt: r.observedAt,
    verifiedAt: r.verifiedAt,
  };
}

export function latestPrice(dealId: string, records: PriceRecord[] = prices): PriceRecord | null {
  return records
    .filter((r) => r.dealId === dealId)
    .reduce<PriceRecord | null>((last, r) => (!last || Date.parse(r.observedAt) > Date.parse(last.observedAt) ? r : last), null);
}

export function pricingForDeal(dealId: string): DealPricing {
  const record = latestPrice(dealId);
  if (!record) throw new Error(`El chollo ${dealId} no tiene ningún precio en prices.json`);
  return pricingFromRecord(record);
}

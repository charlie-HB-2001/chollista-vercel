import { formatDate, formatPrice } from "@/lib/format";
import type { DealPricing } from "@/lib/types";

/** Precio actual, anterior y descuento. Si no está verificado, se identifica como referencia. */
export function PriceBlock({ pricing, layout = "stack" }: { pricing: DealPricing; layout?: "stack" | "inline" }) {
  if (pricing.price === null) return null;
  const verified = pricing.verifiedAt !== null;
  return (
    <div className={layout === "inline" ? "text-right" : ""}>
      <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 ${layout === "inline" ? "justify-end" : ""}`}>
        <span className="tabular text-[1.35rem] font-semibold tracking-[-0.02em] text-ink">{formatPrice(pricing.price)}</span>
        {pricing.previousPrice !== null && (
          <span className="tabular text-[0.85rem] text-muted line-through decoration-muted/60">{formatPrice(pricing.previousPrice)}</span>
        )}
        {pricing.discountPercent !== null && (
          <span className="tabular rounded-md bg-[#e6f4ec] px-1.5 py-0.5 text-[0.76rem] font-semibold text-positive">−{pricing.discountPercent} %</span>
        )}
      </div>
      <p className="mt-1 text-[0.72rem] leading-snug text-muted">
        {verified ? `Comprobado el ${formatDate(pricing.verifiedAt!)}` : `Precio de referencia del ${formatDate(pricing.observedAt)} · sin verificar`}
      </p>
    </div>
  );
}

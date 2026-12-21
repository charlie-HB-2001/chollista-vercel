"use client";

import { BadgeCheck, CircleAlert, History } from "lucide-react";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import type { DealPricing } from "@/lib/types";
import { priceStatus, type PriceStatus } from "@/lib/verification";
import { useNow } from "./use-now";

const badge: Record<PriceStatus, { label: string; className: string; Icon: typeof History }> = {
  verified: { label: "Precio verificado", className: "bg-[#e6f4ec] text-[#176540]", Icon: BadgeCheck },
  stale: { label: "Pendiente de actualizar", className: "bg-subtle text-ink-soft", Icon: History },
  unverified: { label: "Sin verificar", className: "bg-[#fdf1dc] text-[#7a4a00]", Icon: CircleAlert },
};

/** Precio y descuento con su estado de verificación. El verde se reserva a lo comprobado hace menos de 24 horas. */
export function PriceBlock({ pricing }: { pricing: DealPricing }) {
  const now = useNow();
  if (pricing.price === null) return null;
  const status = priceStatus(pricing, now);
  const { label, className, Icon } = badge[status];
  return (
    <div>
      <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.76rem] font-semibold ${className}`}>
        <Icon size={13} strokeWidth={2} aria-hidden />
        {label}
      </span>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={`tabular text-[1.35rem] font-semibold tracking-[-0.02em] ${status === "verified" ? "text-ink" : "text-ink-soft"}`}>{formatPrice(pricing.price)}</span>
        {pricing.previousPrice !== null && (
          <span className="tabular text-[0.85rem] text-ink-soft">
            <span className="sr-only">Precio anterior: </span>
            <s>{formatPrice(pricing.previousPrice)}</s>
          </span>
        )}
        {pricing.discountPercent !== null && (
          <span className={`tabular rounded-md px-1.5 py-0.5 text-[0.76rem] font-semibold ${status === "verified" ? "bg-[#e6f4ec] text-[#176540]" : "bg-subtle text-ink-soft"}`}>
            −{pricing.discountPercent} %
          </span>
        )}
      </div>
      <p className="mt-1 text-[0.76rem] leading-snug text-ink-soft">
        {status === "unverified"
          ? `Datos publicados el ${formatDate(pricing.observedAt)}. Compruébalos en Amazon.`
          : `Comprobado en Amazon el ${formatDateTime(pricing.verifiedAt!)}.${status === "stale" ? " Puede haber cambiado." : ""}`}
      </p>
    </div>
  );
}

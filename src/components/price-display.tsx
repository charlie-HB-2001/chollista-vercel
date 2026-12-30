"use client";

import { BadgeCheck, History } from "lucide-react";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import type { DealPricing } from "@/lib/types";
import { priceStatus, type PriceStatus } from "@/lib/verification";
import { MainNumber } from "./main-number";
import { useNow } from "./use-now";

const badge: Record<Exclude<PriceStatus, "unverified">, { label: string; className: string; Icon: typeof History }> = {
  verified: { label: "Precio verificado", className: "bg-positive-soft text-positive", Icon: BadgeCheck },
  stale: { label: "Pendiente de actualizar", className: "bg-subtle text-ink-soft", Icon: History },
};

/** Porcentaje de rebaja. Úsalo solo con descuentos verificados (lo decide PriceDisplay). */
export function DealBadge({ percent }: { percent: number }) {
  return <span className="tabular rounded-md bg-positive-soft px-2 py-1 text-caption font-semibold text-positive">−{percent} %</span>;
}

/** Estado de la comprobación en Amazon. Lo que no se ha comprobado no lleva etiqueta (decisión del propietario): lo dice la ficha. */
export function PriceStatusBadge({ pricing }: { pricing: DealPricing }) {
  const status = priceStatus(pricing, useNow());
  if (status === "unverified") return null;
  const { label, className, Icon } = badge[status];
  return (
    <span className={`inline-flex min-h-6 items-center gap-1 rounded-full px-2 text-caption font-semibold ${className}`}>
      <Icon size={16} strokeWidth={2} aria-hidden />
      {label}
    </span>
  );
}

/**
 * Precio con su estado y su fecha. El precio anterior y el descuento aparecen
 * solo si se han comprobado en Amazon hace menos de 24 horas. Con `large`, para la ficha,
 * es lo más grande de la página.
 */
export function PriceDisplay({ pricing, large = false, className = "" }: { pricing: DealPricing; large?: boolean; className?: string }) {
  const now = useNow();
  if (pricing.price === null) return null;
  const status = priceStatus(pricing, now);
  const verified = status === "verified";
  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {large ? <MainNumber value={formatPrice(pricing.price)} /> : <span className={`tabular text-heading font-semibold ${verified ? "text-ink" : "text-ink-soft"}`}>{formatPrice(pricing.price)}</span>}
        {verified && pricing.previousPrice !== null && (
          <span className="tabular text-body text-muted">
            <span className="sr-only">Precio anterior: </span>
            <s>{formatPrice(pricing.previousPrice)}</s>
          </span>
        )}
        {verified && pricing.discountPercent !== null && <DealBadge percent={pricing.discountPercent} />}
      </div>
      <p className="mt-2 flex empty:hidden">
        <PriceStatusBadge pricing={pricing} />
      </p>
      <p className="mt-1 text-caption text-muted">
        {status === "unverified"
          ? `Datos publicados el ${formatDate(pricing.observedAt)}. Compruébalos en Amazon.`
          : `Comprobado en Amazon el ${formatDateTime(pricing.verifiedAt!)}.${status === "stale" ? " Puede haber cambiado." : ""}`}
      </p>
    </div>
  );
}

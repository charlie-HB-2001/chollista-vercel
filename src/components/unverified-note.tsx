"use client";

import type { DealPricing } from "@/lib/types";
import { priceStatus } from "@/lib/verification";
import { useNow } from "./use-now";

/** Explica «Sin verificar» cuando algún chollo del listado sigue sin comprobar: no se presenta como oferta vigente. */
export function UnverifiedNote({ deals, className = "" }: { deals: { pricing: DealPricing }[]; className?: string }) {
  const now = useNow();
  if (!deals.some((d) => priceStatus(d.pricing, now) === "unverified")) return null;
  return <p className={`text-caption text-ink-soft ${className}`}>«Sin verificar» significa que no hemos comprobado si la oferta sigue vigente. Míralo en Amazon antes de comprar.</p>;
}

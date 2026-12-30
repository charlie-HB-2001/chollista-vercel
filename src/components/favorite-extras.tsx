"use client";

import Link from "next/link";
import { BadgePercent } from "lucide-react";
import type { FavoriteOffer } from "@/lib/listing";
import type { DealPricing } from "@/lib/types";
import { priceStatus } from "@/lib/verification";
import { PriceDisplay } from "./price-display";
import { useNow } from "./use-now";

/** Precio de un favorito: solo si se comprobó en Amazon hace menos de 24 horas. */
export function FavoritePrice({ pricing, large, className = "" }: { pricing: DealPricing; large?: boolean; className?: string }) {
  const now = useNow();
  if (pricing.price === null || priceStatus(pricing, now) !== "verified") return null;
  return (
    <div className={className}>
      <PriceDisplay pricing={pricing} large={large} />
      <p className="mt-1 text-caption text-muted">El precio y la disponibilidad pueden cambiar.</p>
    </div>
  );
}

/** Indicación secundaria de que el producto tiene también una oferta vigente y verificada. */
export function OfferHint({ offer, className = "" }: { offer: FavoriteOffer; className?: string }) {
  const now = useNow();
  if (priceStatus(offer, now) !== "verified") return null;
  return (
    <Link href={`/chollos?q=${encodeURIComponent(offer.title)}`} className={`relative inline-flex w-fit items-center gap-1.5 text-caption font-medium text-accent-strong hover:underline ${className}`}>
      <BadgePercent size={14} strokeWidth={1.75} aria-hidden />
      También en Chollos
    </Link>
  );
}

"use client";

import { useState } from "react";
import { Hero } from "@/components/hero/hero";
import { useNow } from "@/components/use-now";
import type { HeroProduct, HeroWidgets } from "@/lib/hero";
import type { CategoryId } from "@/lib/types";

/** Solo para la vista previa: enseña las cuatro tarjetas completas con datos inventados. */
function example(now: number): HeroWidgets {
  const at = new Date(now).toISOString();
  const card = (label: HeroProduct["label"], title: string, category: string, id: string, categoryId: CategoryId, price: number, previousPrice: number, more: Partial<HeroProduct> = {}): HeroProduct => ({
    kind: "product", label, title, category, href: "/chollos", product: { id, categoryId, image: null },
    pricing: { currency: "EUR", price, previousPrice, discountPercent: Math.round((1 - price / previousPrice) * 100), source: "amazon_api", observedAt: at, verifiedAt: at },
    publishedAt: at, validUntil: null, votes: null, ...more,
  });
  return {
    flash: card("flash", "Auriculares de ejemplo", "Tecnología", "ejemplo-1", "tecnologia", 219, 379, { validUntil: new Date(now + 7_828_000).toISOString() }),
    low: card("low", "Robot aspirador de ejemplo", "Limpieza y hogar", "ejemplo-2", "limpieza-hogar", 489, 749),
    coupon: { kind: "coupon", coupon: { code: "EJEMPLO20", title: "−20 % extra en tecnología", text: "Se aplica en la cesta, sobre el precio rebajado.", validUntil: null } },
    top: card("top", "Cafetera de ejemplo", "Cocina", "ejemplo-3", "cocina", 279, 429, { votes: 342 }),
  };
}

/** Se queda con la hora de llegada: así la cuenta atrás corre. */
function Started({ now }: { now: number }) {
  const [widgets] = useState(() => example(now));
  return <Hero widgets={widgets} activeDeals={148} />;
}

export function HeroExample() {
  const now = useNow();
  return (
    <>
      {now !== null && <Started now={now} />}
      <p className="text-body text-muted">Página de prueba con productos, precios, votos y cupón inventados. No se publica en la web.</p>
    </>
  );
}

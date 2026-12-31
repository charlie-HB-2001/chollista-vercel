import type { HeroCoupon, HeroPicks } from "@/data/hero";
import { isExpired } from "./ending";
import type { DealEntry, FavoriteEntry } from "./repository";
import { productPath } from "./site";
import type { DealPricing, PublicProduct } from "./types";

/** Interruptor de la portada. */
export type HeroFilter = "todo" | "flash" | "minimos";

/** Lo que dice la etiqueta de una tarjeta con producto. Depende de los datos: nunca promete más de lo que se sabe. */
export type HeroLabel = "flash" | "low" | "drop" | "new" | "top" | "favorite";

export interface HeroProduct {
  kind: "product";
  label: HeroLabel;
  title: string;
  category: string;
  href: string;
  product: Pick<PublicProduct, "id" | "categoryId" | "image">;
  pricing: DealPricing | null;
  publishedAt: string | null;
  validUntil: string | null;
  votes: number | null;
}

/** Sin `coupon`, la tarjeta lleva a los cupones de la propia Amazon. */
export interface HeroCouponCard {
  kind: "coupon";
  coupon: HeroCoupon | null;
}

export interface HeroWidgets {
  flash: HeroProduct | null;
  low: HeroProduct | null;
  coupon: HeroCouponCard;
  top: HeroProduct | null;
}

const fromDeal = (d: DealEntry, label: HeroLabel, votes: number | null = null): HeroProduct => ({
  kind: "product",
  label,
  title: d.headline,
  category: d.category.name,
  href: productPath(d.product),
  product: { id: d.product.id, categoryId: d.product.categoryId, image: d.product.image },
  pricing: d.pricing.verifiedAt ? d.pricing : null,
  publishedAt: d.publishedAt,
  validUntil: d.validUntil,
  votes,
});

const fromFavorite = (f: FavoriteEntry): HeroProduct => ({
  kind: "product",
  label: "favorite",
  title: f.product.name,
  category: f.category.name,
  href: productPath(f.product),
  product: { id: f.product.id, categoryId: f.product.categoryId, image: f.product.image },
  pricing: f.pricing,
  publishedAt: null,
  validUntil: null,
  votes: null,
});

/**
 * Reparte los datos de la web entre las cuatro tarjetas de la portada, sin repetir producto.
 * - Tarjeta principal: el que antes termina; si ninguno tiene fecha, el más rebajado y, si no, el último publicado.
 *   Este último sale como «Nuevo chollo»: sin fecha de fin ni rebaja comprobada no consta que sea flash.
 * - Mínimo histórico: solo el que esté señalado en src/data/hero.ts. Si no, la mayor bajada comprobada o el chollo más reciente.
 * - Top votado: solo con votos. Si no, un favorito destacado.
 */
export function heroWidgets({ deals, favorites, picks, now }: { deals: DealEntry[]; favorites: FavoriteEntry[]; picks: HeroPicks; now: number }): HeroWidgets {
  const used = new Set<string>();
  const take = <T extends { productId: string }>(entry: T | undefined): T | undefined => {
    if (entry) used.add(entry.productId);
    return entry;
  };
  const free = () => deals.filter((d) => !used.has(d.productId) && !isExpired(d, now));
  const discount = (d: DealEntry) => (d.pricing.verifiedAt ? (d.pricing.discountPercent ?? 0) : 0);
  const bestDrop = () => free().filter((d) => discount(d) > 0).sort((a, b) => discount(b) - discount(a))[0];
  const favorite = () => {
    const f = take([...favorites].sort((a, b) => Number(b.featured) - Number(a.featured)).find((x) => !used.has(x.productId)));
    return f ? fromFavorite(f) : null;
  };

  // Lo señalado a mano se reserva antes, para que no lo gaste otra tarjeta. Sin precio comprobado no hay mínimo que enseñar.
  const pickedLow = take(free().find((d) => d.id === picks.historicLowDealId && d.pricing.verifiedAt));
  const pickedTop = take(free().find((d) => d.id === picks.topVoted?.dealId));

  const ending = free().filter((d) => d.validUntil).sort((a, b) => Date.parse(a.validUntil!) - Date.parse(b.validUntil!))[0];
  const flash = take(ending ?? bestDrop() ?? free()[0]);
  const drop = pickedLow ? undefined : take(bestDrop());
  const recent = pickedLow || drop ? undefined : take(free()[0]);

  const coupon = picks.coupon && !isExpired(picks.coupon, now) ? picks.coupon : null;
  return {
    flash: flash ? fromDeal(flash, flash.validUntil || discount(flash) > 0 ? "flash" : "new") : favorite(),
    low: pickedLow ? fromDeal(pickedLow, "low") : drop ? fromDeal(drop, "drop") : recent ? fromDeal(recent, "new") : favorite(),
    coupon: { kind: "coupon", coupon },
    top: pickedTop ? fromDeal(pickedTop, "top", picks.topVoted!.votes) : favorite(),
  };
}

/** Si una tarjeta responde al interruptor. Va por lo que la tarjeta dice ser, no por el hueco que ocupa. */
export function matchesFilter(card: HeroProduct | HeroCouponCard, filter: HeroFilter): boolean {
  if (filter === "todo") return true;
  if (card.kind === "coupon") return filter === "flash" && card.coupon !== null;
  return filter === "flash" ? card.label === "flash" : card.label === "low";
}

/** Tiempo que falta, como «02:10:28» o «3 d 02:10:28»; null si ya ha terminado. */
export function countdown(validUntil: string, now: number): string | null {
  const left = Math.floor((Date.parse(validUntil) - now) / 1000);
  if (left <= 0) return null;
  const days = Math.floor(left / 86_400);
  const clock = [Math.floor((left % 86_400) / 3600), Math.floor((left % 3600) / 60), left % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return days ? `${days} d ${clock}` : clock;
}

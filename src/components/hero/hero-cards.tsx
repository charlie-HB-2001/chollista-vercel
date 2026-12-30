"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Copy, Flame, Sparkles, Star, TicketPercent, TrendingDown, Zap } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AMAZON_COUPONS_PATH, amazonPageUrl } from "@/data/amazon-pages";
import type { HeroCoupon } from "@/data/hero";
import { amazonLinkRel } from "@/lib/amazon";
import { formatDate, formatInt, formatPrice } from "@/lib/format";
import { countdown, type HeroLabel, type HeroProduct } from "@/lib/hero";
import { priceStatus } from "@/lib/verification";
import { AffiliateNote } from "../affiliate-note";
import { ProductIcon } from "../product-icon";
import { useNow } from "../use-now";

const labels: Record<HeroLabel, { text: string; Icon: typeof Zap }> = {
  flash: { text: "Chollo flash", Icon: Zap },
  low: { text: "Mínimo histórico", Icon: TrendingDown },
  drop: { text: "Bajada de precio", Icon: TrendingDown },
  new: { text: "Nuevo chollo", Icon: Sparkles },
  top: { text: "Top votado", Icon: Flame },
  favorite: { text: "Favorito", Icon: Star },
};

function Label({ text, Icon, solid = false }: { text: string; Icon: typeof Zap; solid?: boolean }) {
  return (
    <span className={`inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-caption font-semibold @max-[7.5rem]/tarjeta:whitespace-normal ${solid ? "bg-logo-medio text-white" : "bg-logo-azul/12 text-logo-medio"}`}>
      <Icon size={16} strokeWidth={2} className="shrink-0 @max-[8.5rem]/tarjeta:hidden" aria-hidden />
      {text}
    </span>
  );
}

const everySecond = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};

/** Cuenta atrás hasta el final del chollo. En el HTML del servidor, solo la fecha. */
function Countdown({ validUntil }: { validUntil: string }) {
  const now = useSyncExternalStore(everySecond, () => Math.floor(Date.now() / 1000) * 1000, () => null);
  const left = now === null ? null : countdown(validUntil, now);
  return (
    <time dateTime={validUntil} className="tabular whitespace-nowrap rounded-md bg-logo/8 px-2 py-1 text-caption font-semibold text-logo">
      {now !== null && left && <span className="sr-only">Termina en </span>}
      {now === null ? formatDate(validUntil) : (left ?? "Terminado")}
    </time>
  );
}

/** Bajada entre los dos únicos precios que se conocen: el anterior y el actual. No es un historial. */
function Drop({ from, to }: { from: number; to: number }) {
  const end = 6 + (1 - to / from) * 34;
  return (
    <svg viewBox="0 0 100 48" className="h-12 w-20 shrink-0 @max-[11.5rem]/tarjeta:hidden @min-[18rem]/tarjeta:w-24" aria-hidden>
      <path d={`M4 6 C40 6 52 ${end} 94 ${end} L94 48 L4 48 Z`} className="fill-logo-azul/16" />
      <path d={`M4 6 C40 6 52 ${end} 94 ${end}`} className="fill-none stroke-logo-azul-2" strokeWidth={3} strokeLinecap="round" />
      <circle cx={94} cy={end} r={4} className="fill-logo-azul-2" />
    </svg>
  );
}

function Media({ product, percent }: { product: HeroProduct["product"]; percent: number | null }) {
  const [failed, setFailed] = useState(false);
  const image = failed ? null : product.image;
  return (
    <div className={`relative flex h-12 w-12 shrink-0 items-center @min-[11.5rem]/tarjeta:h-16 @min-[11.5rem]/tarjeta:w-16 @min-[16rem]/tarjeta:h-20 @min-[16rem]/tarjeta:w-20 justify-center rounded-field text-logo ${image ? "bg-panel" : "tablero-icono"}`}>
      {image ? (
        // Amazon no permite guardar copias de sus imágenes: se sirven desde su servidor.
        <Image src={image.src} alt={image.alt} fill unoptimized sizes="80px" onError={() => setFailed(true)} className="rounded-field object-contain p-1" />
      ) : (
        <ProductIcon productId={product.id} categoryId={product.categoryId} className="h-6 w-6 @min-[11.5rem]/tarjeta:h-10 @min-[11.5rem]/tarjeta:w-10" />
      )}
      {percent !== null && <span className="tabular absolute -right-2 -top-2 rounded-full @max-[11.5rem]/tarjeta:hidden bg-logo px-2 py-1 text-caption font-semibold text-white">−{percent} %</span>}
    </div>
  );
}

/** Tarjeta de un producto. Toda ella lleva a su ficha. `main` es la principal: con imagen y cuenta atrás. */
export function ProductWidget({ card, main = false }: { card: HeroProduct; main?: boolean }) {
  const { pricing } = card;
  const now = useNow();
  // Precio anterior y descuento, solo con menos de 24 horas desde que se comprobaron: la misma norma que en PriceDisplay.
  const fresh = pricing !== null && priceStatus(pricing, now) === "verified";
  const previous = fresh ? pricing.previousPrice : null;
  const percent = fresh ? pricing.discountPercent : null;
  const label = labels[card.label];

  const price = pricing?.price != null && (
    <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 whitespace-nowrap">
      <span className="tabular text-heading font-semibold text-logo">{formatPrice(pricing.price)}</span>
      {previous !== null && (
        <span className="tabular text-caption text-logo-suave">
          <span className="sr-only">Precio anterior: </span>
          <s>{formatPrice(previous)}</s>
        </span>
      )}
    </p>
  );
  const open = (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-caption font-semibold text-logo-medio">
      Ver producto
      <ArrowRight size={16} strokeWidth={2} aria-hidden />
    </span>
  );
  const heading = (
    <div className="min-w-0">
      <p className="truncate text-caption text-logo-suave">{card.category}</p>
      <h2 className={`text-body font-semibold text-logo ${main ? "line-clamp-2 @min-[11.5rem]/tarjeta:line-clamp-3" : "line-clamp-2"}`}>
        <Link href={card.href} className="after:absolute after:inset-0 after:rounded-card">
          {card.title}
        </Link>
      </h2>
    </div>
  );

  const stamp = card.validUntil ? (
    <Countdown validUntil={card.validUntil} />
  ) : (
    card.publishedAt && (
      <time dateTime={card.publishedAt} className="tabular whitespace-nowrap text-caption text-logo-suave">
        {formatDate(card.publishedAt)}
      </time>
    )
  );

  const votes = card.votes !== null && (
    <span className="tabular inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full bg-logo-azul/12 px-2 text-caption font-semibold text-logo-medio">
      <Flame size={16} strokeWidth={2} className="shrink-0 @max-[11.5rem]/tarjeta:hidden" aria-hidden />
      {formatInt(card.votes)} {card.votes === 1 ? "voto" : "votos"}
    </span>
  );
  const saving = percent !== null && (card.label === "top" || main ? `−${percent} %` : `−${formatPrice(previous! - pricing!.price!)}`);
  // En las tarjetas estrechas del móvil, todas llevan la imagen arriba y, a su lado, el dato que las distingue.
  const compactTop = (
    <div className="mt-2 flex items-center gap-2 @max-[7.5rem]/tarjeta:flex-wrap @min-[11.5rem]/tarjeta:hidden">
      <Media product={card.product} percent={null} />
      <div className="tabular flex min-w-0 flex-col items-start gap-1 text-caption font-semibold text-logo-medio">
        {saving && <span className="whitespace-nowrap px-1">{saving}</span>}
        {main ? stamp : votes}
      </div>
    </div>
  );

  return (
    <>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <Label {...label} solid={main} />
        {main && <span className="@max-[11.5rem]/tarjeta:hidden">{stamp}</span>}
        {!main && saving && <span className="tabular text-caption font-semibold text-logo-medio @max-[11.5rem]/tarjeta:hidden">{saving}</span>}
      </div>
      {compactTop}
      {main ? (
        <div className="mt-2 flex flex-1 flex-col gap-2 @min-[11.5rem]/tarjeta:mt-4 @min-[11.5rem]/tarjeta:flex-row @min-[11.5rem]/tarjeta:items-center @min-[16rem]/tarjeta:gap-4">
          <div className="@max-[11.5rem]/tarjeta:hidden">
            <Media product={card.product} percent={percent} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            {heading}
            <div className="mt-auto pt-1">{price || open}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-2">{heading}</div>
          <div className="mt-auto flex items-end justify-between gap-2 pt-1 @min-[11.5rem]/tarjeta:pt-4">
            {price || open}
            {previous !== null && card.label !== "top" && <Drop from={previous} to={pricing!.price!} />}
            {votes && <span className="@max-[11.5rem]/tarjeta:hidden">{votes}</span>}
          </div>
        </>
      )}
    </>
  );
}

/** Copia sin el permiso del portapapeles, para los navegadores que no lo dan. */
function copyWithSelection(input: HTMLInputElement | null): boolean {
  input?.select();
  return document.execCommand("copy");
}

function CopyCode({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === "idle") return;
    const id = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    const done = await (navigator.clipboard?.writeText(code).then(() => true) ?? Promise.reject()).catch(() => copyWithSelection(input.current));
    setState(done ? "copied" : "failed");
  };
  return (
    <div className="flex items-center gap-2 rounded-field border border-dashed @max-[11.5rem]/tarjeta:flex-col @max-[11.5rem]/tarjeta:items-stretch @max-[11.5rem]/tarjeta:pl-1 border-logo-medio/60 bg-logo/4 p-1 pl-2 @min-[16rem]/tarjeta:pl-4">
      <input ref={input} readOnly value={code} aria-label="Código del cupón" className="tabular min-w-0 flex-1 bg-transparent @max-[11.5rem]/tarjeta:text-center text-body font-semibold text-logo outline-none" />
      <button type="button" onClick={copy} className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-control bg-logo-medio px-2 text-caption font-semibold text-white transition-colors hover:bg-logo">
        {state === "copied" ? <Check size={16} strokeWidth={2} aria-hidden /> : <Copy size={16} strokeWidth={2} className="@max-[14rem]/tarjeta:hidden" aria-hidden />}
        {state === "copied" ? "Copiado" : "Copiar"}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? `Código ${code} copiado` : state === "failed" ? "No se ha podido copiar. Selecciona el código y cópialo a mano." : ""}
      </span>
    </div>
  );
}

export function CouponWidget({ coupon }: { coupon: HeroCoupon | null }) {
  return (
    <>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <Label text={coupon ? "Cupón exclusivo" : "Cupones"} Icon={TicketPercent} />
        {coupon?.validUntil && <span className="tabular text-caption text-logo-suave">Hasta el {formatDate(coupon.validUntil)}</span>}
      </div>
      <h2 className="mt-2 line-clamp-2 text-body font-semibold text-logo">{coupon ? coupon.title : "Cupones de Amazon"}</h2>
      <p className="line-clamp-2 text-caption text-logo-suave">{coupon ? coupon.text : "Se activan en su web antes de comprar."}</p>
      <div className="mt-auto pt-4">
        {coupon ? (
          <CopyCode code={coupon.code} />
        ) : (
          <>
            <AffiliateNote className="mb-1" />
            <a
              href={amazonPageUrl(AMAZON_COUPONS_PATH)}
              target="_blank"
              rel={amazonLinkRel()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-control bg-logo-medio px-2 text-caption font-semibold text-white transition-colors hover:bg-logo"
            >
              Ver cupones
              <span className="sr-only"> en Amazon (se abre en una pestaña nueva)</span>
              <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
            </a>
          </>
        )}
      </div>
    </>
  );
}

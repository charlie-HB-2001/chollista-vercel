"use client";

import { BadgeCheck, CircleAlert, History, Percent, Tag } from "lucide-react";
import { daysLeft, daysSince, daysText, elapsed } from "@/lib/deal-age";
import { dealEnding } from "@/lib/ending";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import type { DealPricing } from "@/lib/types";
import { priceStatus } from "@/lib/verification";
import { InfoRow } from "./info-list";
import { BigFigure, ProgressBar } from "./main-figure";
import { useNow } from "./use-now";

interface Props {
  /** El precio de un favorito solo se enseña si se comprobó en Amazon hace menos de 24 horas. */
  pricing: DealPricing | null;
  deal: { publishedAt: string; validUntil: string | null } | null;
}

function usePrice({ pricing, deal }: Props) {
  const now = useNow();
  if (!pricing || pricing.price === null) return null;
  const status = priceStatus(pricing, now);
  if (!deal && status !== "verified") return null;
  return { price: pricing.price, status, previous: status === "verified" ? pricing.previousPrice : null, percent: status === "verified" ? pricing.discountPercent : null };
}

const priceLine = { verified: "Precio comprobado en Amazon.", stale: "Precio pendiente de actualizar. Puede haber cambiado.", unverified: "Precio sin verificar. Compruébalo en Amazon." };

const unchecked = "No hemos comprobado si sigue vigente: míralo en Amazon.";

/** Sin precio que enseñar: cuánto queda, si se sabe cuándo termina, o cuánto hace que se publicó. */
function timeAnswer(deal: NonNullable<Props["deal"]>, now: number, ended: boolean) {
  if (ended) return { figure: "Terminada", line: "Esta oferta ya no está en plazo." };
  if (deal.validUntil) {
    const left = daysLeft(deal.validUntil, now);
    return { figure: daysText(left), line: left === 0 ? `${dealEnding(deal.validUntil, now).text}. ${unchecked}` : `para que termine la oferta. ${unchecked}` };
  }
  const days = daysSince(deal.publishedAt, now);
  return { figure: daysText(days), line: `${days === 0 ? "Se ha publicado hoy" : "desde que se publicó"}. ${unchecked}` };
}

/**
 * Lo primero de la ficha: cuánto cuesta. Sin un precio que se pueda enseñar, el tiempo que le queda
 * al chollo o el que lleva publicado. Debajo, si conviene fiarse y, si se sabe cuándo termina, cuánto plazo queda.
 */
export function ProductAnswer({ pricing, deal, renderedAt }: Props & { /** Hora del HTML del servidor, hasta que el navegador pone la suya. */ renderedAt: number }) {
  const now = useNow() ?? renderedAt;
  const price = usePrice({ pricing, deal });
  if (!price && !deal) return null;
  const ended = !!deal?.validUntil && Date.parse(deal.validUntil) <= now;
  const answer = price
    ? {
        figure: formatPrice(price.price),
        line: price.percent !== null && price.previous !== null ? `Cuesta un ${price.percent} % menos que antes. ${priceLine.verified}` : priceLine[price.status],
      }
    : timeAnswer(deal!, now, ended);
  return (
    <div>
      <p>
        <BigFigure>{answer.figure}</BigFigure>
        <span className="mt-2 block max-w-xl text-body font-medium text-ink">{answer.line}</span>
      </p>
      {deal?.validUntil && <ProgressBar value={elapsed(deal.publishedAt, deal.validUntil, now)} start={`Publicado el ${formatDate(deal.publishedAt)}`} end={dealEnding(deal.validUntil, now).text} />}
    </div>
  );
}

const iconProps = { size: 19, strokeWidth: 1.5, "aria-hidden": true } as const;

/** Las filas del precio en la lista de la ficha. */
export function PriceRows(props: Props) {
  const price = usePrice(props);
  if (!price) return null;
  const { verifiedAt, observedAt } = props.pricing!;
  const Icon = { verified: BadgeCheck, stale: History, unverified: CircleAlert }[price.status];
  return (
    <>
      {price.previous !== null && <InfoRow icon={<Tag {...iconProps} />} label="Precio anterior" value={<s>{formatPrice(price.previous)}</s>} />}
      {price.percent !== null && <InfoRow icon={<Percent {...iconProps} />} label="Descuento" value={`−${price.percent} %`} />}
      <InfoRow icon={<Icon {...iconProps} />} label={verifiedAt ? "Comprobado en Amazon" : "Precio publicado"} value={verifiedAt ? formatDateTime(verifiedAt) : formatDate(observedAt)} />
    </>
  );
}

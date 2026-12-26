import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { adsEnabled, pickAd, type Ad } from "@/data/ads";
import { cachedNow } from "@/lib/repository";

/**
 * Hueco de anuncios. No va junto a productos ni a enlaces a Amazon (docs/PUBLICIDAD.md).
 * Si está apagado o no hay nada que poner, no ocupa sitio.
 */
export async function AdSlot({ path, className }: { path: string; className?: string }) {
  if (!adsEnabled()) return null;
  const ad = pickAd(await cachedNow(), path);
  return ad && <AdBox ad={ad} className={className} />;
}

export function AdBox({ ad, className = "" }: { ad: Ad; className?: string }) {
  const paid = ad.kind === "paid";
  const label = paid ? `Publicidad de ${ad.advertiser}` : "De Chollista";
  const linkClass = "-mb-2 mt-1 inline-flex min-h-11 items-center gap-1.5 text-label font-semibold text-accent-strong hover:underline";
  return (
    <aside aria-label={label} className={`rounded-card border border-line bg-canvas p-4 md:p-5 ${className}`}>
      <p className="text-caption font-semibold text-muted">{label}</p>
      <p className="mt-1 text-body font-semibold text-ink">{ad.title}</p>
      <p className="mt-0.5 text-label text-ink-soft">{ad.text}</p>
      {ad.href.startsWith("https:") ? (
        <a href={ad.href} target="_blank" rel={paid ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer"} className={linkClass}>
          {ad.cta}
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
          <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
        </a>
      ) : (
        <Link href={ad.href} className={linkClass}>
          {ad.cta}
          <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
        </Link>
      )}
    </aside>
  );
}

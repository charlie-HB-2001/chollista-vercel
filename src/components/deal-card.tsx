import { CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { DealEntry } from "@/lib/repository";
import { AmazonButton } from "./amazon-button";
import { PriceBlock } from "./price";
import { ProductVisual } from "./product-visual";

const cardBase =
  "group relative flex h-full flex-col rounded-2xl border border-line bg-panel p-2.5 shadow-xs transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-hover";

export function DealCard({ deal }: { deal: DealEntry }) {
  const { product, category, pricing } = deal;
  return (
    <article id={deal.id} className={cardBase}>
      <ProductVisual product={product} className="aspect-[16/10]">
        <span className="absolute left-2.5 top-2.5 rounded-full border border-line bg-panel/90 px-2.5 py-1 text-[0.72rem] font-medium text-ink-soft backdrop-blur">
          {category.name}
        </span>
      </ProductVisual>
      <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3.5">
        <h3 className="text-[0.98rem] font-semibold leading-snug tracking-[-0.01em]">{deal.headline}</h3>
        <p className="mt-1 line-clamp-2 text-[0.86rem] leading-relaxed text-muted">{deal.summary}</p>
        <div className="mt-auto pt-4">
          <PriceBlock pricing={pricing} />
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
            <time dateTime={deal.publishedAt} className="inline-flex items-center gap-1.5 text-[0.78rem] text-muted">
              <CalendarDays size={14} strokeWidth={1.75} aria-hidden />
              {formatDate(deal.publishedAt)}
            </time>
            <AmazonButton product={product} label="Ver oferta" size="sm" />
          </div>
        </div>
      </div>
    </article>
  );
}

export function DealRow({ deal }: { deal: DealEntry }) {
  const { product, category, pricing } = deal;
  return (
    <article
      id={deal.id}
      className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-3 px-3 py-3 transition-colors duration-150 hover:bg-accent-softer md:grid-cols-[4.5rem_minmax(0,1fr)_8rem_6.5rem_14rem_auto] md:px-4"
    >
      <ProductVisual product={product} compact className="aspect-square w-[4.5rem]" />
      <div className="min-w-0">
        <h3 className="truncate text-[0.95rem] font-semibold tracking-[-0.01em]">{deal.headline}</h3>
        <p className="mt-0.5 line-clamp-1 text-[0.84rem] text-muted">{deal.summary}</p>
        <p className="mt-1 text-[0.76rem] text-muted md:hidden">
          {category.name} · {formatDate(deal.publishedAt)}
        </p>
      </div>
      <span className="hidden text-[0.85rem] text-ink-soft md:block">{category.name}</span>
      <time dateTime={deal.publishedAt} className="tabular hidden text-[0.85rem] text-ink-soft md:block">
        {formatDate(deal.publishedAt)}
      </time>
      <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:block">
        <PriceBlock pricing={pricing} />
        <div className="md:hidden">
          <AmazonButton product={product} label="Ver oferta" size="sm" />
        </div>
      </div>
      <div className="hidden md:block">
        <AmazonButton product={product} label="Ver oferta" size="sm" />
      </div>
    </article>
  );
}

export { cardBase };

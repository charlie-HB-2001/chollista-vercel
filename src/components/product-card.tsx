import { CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { ProductListing } from "@/lib/listing";
import { AmazonButton } from "./amazon-button";
import { PriceDisplay } from "./price-display";
import { ProductMedia } from "./product-media";

function PublishedDate({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="tabular inline-flex items-center gap-1.5 whitespace-nowrap text-caption text-muted">
      <CalendarDays size={14} strokeWidth={1.75} aria-hidden />
      <span className="sr-only">Publicado el </span>
      {formatDate(iso)}
    </time>
  );
}

function Action({ item, className }: { item: ProductListing; className?: string }) {
  return item.kind === "deal" ? (
    <AmazonButton product={item.product} label="Ver oferta" variant="primary" className={className} />
  ) : (
    <AmazonButton product={item.product} className={className} />
  );
}

/**
 * Tarjeta única para Chollos y Favoritos. Título y texto tienen un máximo de
 * líneas, y la acción queda siempre abajo, alineada con el resto de la fila.
 */
export function ProductCard({ item, media }: { item: ProductListing; media: "tile" | "photo" }) {
  const { product, pricing, publishedAt } = item;
  const meta = (
    <div className="min-w-0">
      <p className="truncate text-caption font-medium text-accent-strong">{item.categoryName}</p>
      {product.brand && <p className="truncate text-caption text-muted">{product.brand}</p>}
    </div>
  );
  return (
    <article
      id={item.id}
      className="flex h-full flex-col rounded-card border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover"
    >
      {media === "photo" ? (
        <>
          <ProductMedia product={product} variant="photo" />
          <div className="mt-3">{meta}</div>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <ProductMedia product={product} variant="tile" />
          {meta}
        </div>
      )}
      <h3 className="mt-3 line-clamp-2 text-[1rem] font-semibold leading-snug tracking-[-0.01em]">{item.title}</h3>
      <p className="mb-4 mt-1 line-clamp-3 text-label text-muted">{item.text}</p>
      {pricing && <PriceDisplay pricing={pricing} className="mb-4" />}
      <div className="mt-auto flex items-center justify-between gap-2">
        {publishedAt && <PublishedDate iso={publishedAt} />}
        <Action item={item} className={publishedAt ? "" : "w-full"} />
      </div>
    </article>
  );
}

/** El mismo producto en una línea, para la vista de lista. */
export function ProductRow({ item }: { item: ProductListing }) {
  const { product, pricing, publishedAt } = item;
  return (
    <article
      id={item.id}
      className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 px-3 py-3 transition-colors duration-150 hover:bg-accent-softer md:flex md:px-4"
    >
      <ProductMedia product={product} variant="tile" />
      <div className="min-w-0 md:flex-1">
        <h3 className="line-clamp-2 text-body font-semibold leading-snug md:line-clamp-1">{item.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-label text-muted">{item.text}</p>
        <p className="mt-0.5 truncate text-caption text-ink-soft md:hidden">{[item.categoryName, product.brand].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="hidden w-36 shrink-0 text-caption md:block">
        <p className="truncate text-ink-soft">{item.categoryName}</p>
        <p className="truncate text-muted">{product.brand}</p>
      </div>
      {pricing && pricing.price !== null && <PriceDisplay pricing={pricing} className="col-span-2 md:w-52 md:shrink-0" />}
      <div className="col-span-2 flex items-center justify-between gap-3 md:justify-end">
        {publishedAt && <PublishedDate iso={publishedAt} />}
        <Action item={item} className={publishedAt ? "" : "w-full md:w-auto"} />
      </div>
    </article>
  );
}

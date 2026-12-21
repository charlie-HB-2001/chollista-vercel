import { CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { ProductListing } from "@/lib/listing";
import { AmazonButton } from "./amazon-button";
import { FavoritePrice, OfferHint } from "./favorite-extras";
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
    <AmazonButton product={item.product} variant="primary" className={className} />
  ) : (
    <AmazonButton product={item.product} className={className} />
  );
}

/** En Favoritos el precio solo aparece si está verificado y vigente. */
function Price({ item, className }: { item: ProductListing; className?: string }) {
  if (!item.pricing) return null;
  return item.kind === "deal" ? <PriceDisplay pricing={item.pricing} className={className} /> : <FavoritePrice pricing={item.pricing} className={className} />;
}

/** Un chollo sin precio que mostrar no lleva PriceDisplay: aquí se dice que sigue sin comprobar. */
function DealNotice({ item }: { item: ProductListing }) {
  if (item.kind !== "deal" || !item.pricing) return null;
  return (
    <p className="text-caption text-muted">
      {item.pricing.price === null && <span className="font-medium text-ink-soft">Sin verificar. </span>}
      El precio y la disponibilidad pueden cambiar.
    </p>
  );
}

/**
 * Tarjeta única para Chollos y Favoritos. Título y texto tienen un máximo de
 * líneas, y la acción queda siempre abajo, alineada con el resto de la fila.
 */
export function ProductCard({ item, media }: { item: ProductListing; media: "tile" | "photo" }) {
  const { product, publishedAt } = item;
  const meta = (
    <div className="min-w-0">
      <p className="truncate text-caption font-medium text-accent-strong">{item.categoryName}</p>
      {product.brand && <p className="truncate text-caption text-muted">{product.brand}</p>}
    </div>
  );
  return (
    <article
      id={item.id}
      className="@container flex h-full flex-col rounded-card border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover"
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
      <Price item={item} className="mb-4" />
      {item.offer && <OfferHint offer={item.offer} className="mb-3" />}
      {/* En tarjetas estrechas la fecha y el botón no caben en una línea. */}
      <div className="mt-auto flex flex-col gap-2.5 @2xs:flex-row @2xs:items-center @2xs:justify-between">
        {publishedAt && <PublishedDate iso={publishedAt} />}
        <Action item={item} className={publishedAt ? "" : "w-full"} />
      </div>
      {item.kind === "deal" && (
        <div className="mt-3 border-t border-line pt-2.5">
          <DealNotice item={item} />
        </div>
      )}
    </article>
  );
}

/** Clases de la fila cuando cabe en una línea. Con precio necesita más ancho. */
const rowLayout = {
  plain: { row: "md:flex md:px-4", main: "md:flex-1", title: "md:line-clamp-1", inlineMeta: "md:hidden", meta: "md:block", end: "md:justify-end", action: "w-full md:w-auto" },
  priced: { row: "xl:flex xl:px-4", main: "xl:flex-1", title: "xl:line-clamp-1", inlineMeta: "xl:hidden", meta: "xl:block", end: "xl:justify-end", action: "w-full xl:w-auto" },
};

/** El mismo producto en una línea, para la vista de lista. */
export function ProductRow({ item }: { item: ProductListing }) {
  const { product, pricing, publishedAt } = item;
  const hasPrice = pricing !== null && pricing.price !== null;
  const layout = hasPrice ? rowLayout.priced : rowLayout.plain;
  return (
    <article
      id={item.id}
      className={`grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 px-3 py-3 transition-colors duration-150 hover:bg-accent-softer ${layout.row}`}
    >
      <ProductMedia product={product} variant="tile" />
      <div className={`min-w-0 ${layout.main}`}>
        <h3 className={`line-clamp-2 text-body font-semibold leading-snug ${layout.title}`}>{item.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-label text-muted">{item.text}</p>
        <p className={`mt-0.5 truncate text-caption text-ink-soft ${layout.inlineMeta}`}>{[item.categoryName, product.brand].filter(Boolean).join(" · ")}</p>
        <DealNotice item={item} />
        {item.offer && <OfferHint offer={item.offer} className="mt-1" />}
      </div>
      <div className={`hidden w-36 shrink-0 text-caption ${layout.meta}`}>
        <p className="truncate text-ink-soft">{item.categoryName}</p>
        <p className="truncate text-muted">{product.brand}</p>
      </div>
      {hasPrice && <Price item={item} className="col-span-2 xl:w-52 xl:shrink-0" />}
      <div className={`col-span-2 flex items-center justify-between gap-3 ${layout.end}`}>
        {publishedAt && <PublishedDate iso={publishedAt} />}
        <Action item={item} className={publishedAt ? "" : layout.action} />
      </div>
    </article>
  );
}

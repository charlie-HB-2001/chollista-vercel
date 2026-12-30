import Link from "next/link";
import { CalendarDays, MessageCircle, Star } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { ProductListing } from "@/lib/listing";
import { productPath } from "@/lib/site";
import { AmazonButton } from "./amazon-button";
import { categoryTone } from "./category-icon";
import { DealEnding } from "./deal-ending";
import { FavoritePrice, OfferHint } from "./favorite-extras";
import { PriceDisplay, PriceStatusBadge } from "./price-display";
import { ProductMedia } from "./product-media";
import { SaveButton } from "./save-button";

type Media = "tile" | "photo";

/** Nombre con enlace a la ficha. El enlace ocupa toda la tarjeta: los demás van por encima, con `relative`. */
function Title({ item, className }: { item: ProductListing; className: string }) {
  return (
    <h3 className={`line-clamp-2 font-semibold [overflow-wrap:anywhere] ${className}`}>
      <Link href={productPath(item.product)} className="after:absolute after:inset-0 hover:text-accent-strong">
        {item.title}
      </Link>
    </h3>
  );
}

/** Categoría, con su tono, y marca en una línea. */
function Meta({ item, category = true, className = "" }: { item: ProductListing; category?: boolean; className?: string }) {
  const { brand, categoryId } = item.product;
  // Sin marca se dice la categoría, para no dejar la línea vacía.
  const showCategory = category || !brand;
  return (
    <p className={`truncate text-caption text-muted ${className}`}>
      {showCategory && <span className={`font-semibold ${categoryTone(categoryId).text}`}>{item.categoryName}</span>}
      {showCategory && brand && " · "}
      {brand}
    </p>
  );
}

/** Quién ha propuesto un favorito que no es de la selección propia. */
export const originLabel = { users: "Propuesto por nuestros usuarios", channel: "Visto en Telegram" } as const;

function OriginBadge({ origin }: { origin: ProductListing["origin"] }) {
  if (!origin) return null;
  return (
    <p className="mt-2 flex min-h-6 w-fit items-center gap-1 rounded-control bg-accent-softer px-2 text-caption font-medium text-accent-strong">
      <MessageCircle size={12} strokeWidth={1.75} className="shrink-0" aria-hidden />
      {originLabel[origin]}
    </p>
  );
}

/** Precio con su estado, o solo el estado (si se ha comprobado) cuando no hay precio que enseñar, y las fechas de publicación y de fin. */
function DealStatus({ item, className = "" }: { item: ProductListing; className?: string }) {
  if (!item.pricing) return null;
  return (
    <div className={className}>
      {item.pricing.price === null ? <PriceStatusBadge pricing={item.pricing} /> : <PriceDisplay pricing={item.pricing} />}
      {item.publishedAt && (
        <time dateTime={item.publishedAt} className="tabular inline-flex min-h-6 items-center gap-2 whitespace-nowrap text-caption text-muted">
          <CalendarDays size={16} strokeWidth={1.75} aria-hidden />
          Publicado el {formatDate(item.publishedAt)}
        </time>
      )}
      {item.validUntil && <DealEnding validUntil={item.validUntil} />}
    </div>
  );
}

/** Acompaña al precio. Sin precio que enseñar no hace falta: lo dice el pie de todas las páginas. */
function DealNotice({ item, className = "" }: { item: ProductListing; className?: string }) {
  if (!item.pricing || item.pricing.price === null) return null;
  return <p className={`text-caption text-muted ${className}`}>El precio y la disponibilidad pueden cambiar.</p>;
}

/** El mismo producto está en el catálogo estable. */
function FavoriteLink({ item, className = "" }: { item: ProductListing; className?: string }) {
  if (!item.inFavorites) return null;
  return (
    <Link href={`/favoritos?q=${encodeURIComponent(item.product.name)}`} className={`relative flex w-fit items-center gap-2 text-caption font-medium text-accent-strong hover:underline max-md:min-h-12 md:min-h-6 ${className}`}>
      <Star size={16} strokeWidth={1.75} aria-hidden />
      También en Favoritos
    </Link>
  );
}

/** Tarjeta desde 768 px. En móvil es una fila más del listado, sin borde. */
const cardClass = "max-md:py-4 md:rounded-card md:border md:border-line md:bg-panel md:relleno-4 md:transition-[border-color,box-shadow] md:duration-150 md:hover:border-line-strong md:hover:shadow-hover";

/** Un chollo en una fila ancha; en móvil, sus partes se apilan. */
function DealRow({ item }: { item: ProductListing }) {
  return (
    <article id={item.id} className="relative grid h-full content-center grid-cols-[3rem_minmax(0,1fr)] gap-x-4 gap-y-4 py-4 md:grid-cols-[4rem_minmax(0,1fr)_auto] md:items-center md:gap-y-0 xl:grid-cols-[4rem_minmax(0,1fr)_12rem_auto]">
      <ProductMedia product={item.product} variant="row" className="md:row-span-3 md:self-start xl:row-span-2 xl:row-start-1 xl:self-center" />
      <div className="min-w-0 max-md:self-center md:self-end">
        <Meta item={item} />
        <Title item={item} className="mt-1 text-body" />
      </div>
      <div className="col-span-2 md:col-span-1 md:col-start-2 md:self-start">
        <p className="line-clamp-2 text-body text-muted">{item.text}</p>
        <DealNotice item={item} className="mt-1" />
        <FavoriteLink item={item} />
      </div>
      <DealStatus item={item} className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 md:col-span-1 md:col-start-2 md:mt-2 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:mt-0 xl:flex-col xl:items-start" />
      <div className="col-span-2 flex items-center gap-2 md:col-span-1 md:col-start-3 md:row-span-3 md:row-start-1 xl:col-start-4 xl:row-span-2 xl:row-start-1">
        <AmazonButton product={item.product} variant="primary" className="relative max-md:flex-1" />
        <SaveButton productId={item.product.id} name={item.title} className="relative" />
      </div>
    </article>
  );
}

function DealCard({ item, media }: { item: ProductListing; media: Media }) {
  return (
    <article id={item.id} className={`relative flex h-full flex-col ${cardClass}`}>
      <div className={`flex items-start gap-4 ${media === "photo" ? "md:flex-col" : ""}`}>
        <ProductMedia product={item.product} variant={media === "photo" ? "photo-md" : "small"} />
        <div className="min-w-0">
          <Meta item={item} />
          <Title item={item} className="mt-1 text-body" />
        </div>
      </div>
      <p className="mb-4 mt-4 line-clamp-3 text-body text-muted">{item.text}</p>
      <DealStatus item={item} className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2" />
      <FavoriteLink item={item} className="mt-2" />
      <div className="mt-4 flex items-center gap-2">
        <AmazonButton product={item.product} variant="primary" className="relative flex-1" />
        <SaveButton productId={item.product.id} name={item.title} className="relative" />
      </div>
      <DealNotice item={item} className="mt-2" />
    </article>
  );
}

/**
 * Un favorito. En móvil siempre es una fila corta, para recorrer el catálogo
 * deprisa; desde 768 px, una tarjeta compacta o una fila con descripción.
 */
function FavoriteItem({ item, view, media, showCategory, saveOnMobile = false }: { item: ProductListing; view: "card" | "row"; media: Media; showCategory: boolean; saveOnMobile?: boolean }) {
  const card = view === "card";
  const photo = card && media === "photo";
  const full = card ? "col-span-full" : "col-span-full md:col-span-1 md:col-start-2";
  return (
    <article
      id={item.id}
      className={`relative grid h-full grid-cols-[3rem_minmax(0,1fr)_auto] content-center items-center gap-x-4 gap-y-2 ${
        card
          ? `md:grid-cols-[3rem_minmax(0,1fr)] md:items-start md:gap-y-4 ${cardClass} ${photo ? "md:grid-rows-[auto_auto_1fr]" : "md:grid-rows-[auto_1fr]"}`
          : "py-4 md:grid-cols-[4rem_minmax(0,1fr)_auto] md:gap-y-1"
      }`}
    >
      <ProductMedia product={item.product} variant={photo ? "photo-md" : card ? "small" : "row"} className={photo ? "md:col-span-full" : card ? "" : "md:row-span-2"} />
      <div className={`min-w-0 ${photo ? "md:col-span-full" : ""}`}>
        <Meta item={item} category={showCategory} />
        <Title item={item} className="mt-1 text-body" />
        <OriginBadge origin={item.origin} />
      </div>
      <p className={`max-md:hidden text-body text-muted ${full} ${card ? "line-clamp-2 self-start" : "line-clamp-1"}`}>{item.text}</p>
      {(item.pricing || item.offer) && (
        <div className={`${full} empty:hidden`}>
          {item.pricing && <FavoritePrice pricing={item.pricing} />}
          {item.offer && <OfferHint offer={item.offer} className="max-md:min-h-12" />}
        </div>
      )}
      {/* En móvil el botón va junto al nombre y su texto visible es más corto. */}
      <div className={`flex items-center gap-2 max-md:col-start-3 max-md:row-start-1 ${card ? "md:col-span-full" : "md:col-start-3 md:row-span-2 md:row-start-1"}`}>
        <AmazonButton product={item.product} short variant="primary" className={`relative ${card ? "md:flex-1" : ""}`} />
        <SaveButton productId={item.product.id} name={item.title} className={`relative ${saveOnMobile ? "" : "max-md:hidden"}`} />
      </div>
    </article>
  );
}

interface ProductCardProps {
  item: ProductListing;
  media?: Media;
  /** En un listado ya agrupado por categoría no hace falta repetirla. */
  showCategory?: boolean;
  /** Botón de guardar también en las filas cortas del móvil. */
  saveOnMobile?: boolean;
}

/** Tarjeta para la vista de cuadrícula. */
export function ProductCard({ item, media = "tile", showCategory = true, saveOnMobile }: ProductCardProps) {
  return item.kind === "deal" ? <DealCard item={item} media={media} /> : <FavoriteItem item={item} view="card" media={media} showCategory={showCategory} saveOnMobile={saveOnMobile} />;
}

/** El mismo producto en una fila, para la vista de lista. */
export function ProductRow({ item, showCategory = true, saveOnMobile }: ProductCardProps) {
  return item.kind === "deal" ? <DealRow item={item} /> : <FavoriteItem item={item} view="row" media="tile" showCategory={showCategory} saveOnMobile={saveOnMobile} />;
}

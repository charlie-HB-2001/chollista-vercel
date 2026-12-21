import type { FavoriteEntry } from "@/lib/repository";
import { AmazonButton } from "./amazon-button";
import { cardBase } from "./deal-card";
import { ProductVisual } from "./product-visual";

export function FavoriteCard({ item }: { item: FavoriteEntry }) {
  const { product, category } = item;
  return (
    <article className={cardBase}>
      <ProductVisual product={product} className="aspect-[16/10]" />
      <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3.5">
        <p className="text-[0.74rem] font-medium text-accent">{category.name}</p>
        <h3 className="mt-1 text-[0.98rem] font-semibold leading-snug tracking-[-0.01em]">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-[0.86rem] leading-relaxed text-muted">{product.description}</p>
        <div className="mt-auto pt-4">
          <AmazonButton product={product} className="w-full" />
        </div>
      </div>
    </article>
  );
}

export function FavoriteRow({ item }: { item: FavoriteEntry }) {
  const { product, category } = item;
  return (
    <article className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-3 px-3 py-3 transition-colors duration-150 hover:bg-accent-softer md:grid-cols-[4.5rem_minmax(0,1fr)_10rem_auto] md:px-4">
      <ProductVisual product={product} compact className="aspect-square w-[4.5rem]" />
      <div className="min-w-0">
        <h3 className="truncate text-[0.95rem] font-semibold tracking-[-0.01em]">
          {product.name}
          {product.brand && <span className="ml-2 text-[0.8rem] font-normal text-muted">{product.brand}</span>}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[0.84rem] text-muted">{product.description}</p>
        <p className="mt-1 text-[0.76rem] text-accent md:hidden">{category.name}</p>
      </div>
      <span className="hidden text-[0.85rem] text-ink-soft md:block">{category.name}</span>
      <div className="col-span-2 md:col-span-1">
        <AmazonButton product={product} size="sm" className="w-full md:w-auto" />
      </div>
    </article>
  );
}

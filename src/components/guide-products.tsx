import Link from "next/link";
import type { ProductListing } from "@/lib/listing";
import { productPath } from "@/lib/site";
import { AmazonButton } from "./amazon-button";
import { ProductMedia } from "./product-media";

/** Productos de una guía. A diferencia de los listados, enseña siempre entero por qué se enlaza cada uno. */
export function GuideProducts({ items }: { items: { listing: ProductListing; why: string }[] }) {
  return (
    <ul className="max-w-3xl divide-y divide-line">
      {items.map(({ listing: { product }, why }) => (
        <li key={product.id} className="grid grid-cols-[3rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-2.5 py-4 md:grid-cols-[3.25rem_minmax(0,1fr)_auto] md:items-center">
          <ProductMedia product={product} variant="small" />
          <div className="min-w-0">
            <h3 className="text-body font-semibold leading-snug [overflow-wrap:anywhere]">
              <Link href={productPath(product)} className="hover:text-accent-strong hover:underline">
                {product.name}
              </Link>
            </h3>
            {product.brand && <p className="text-caption text-muted">{product.brand}</p>}
            <p className="mt-1 text-label text-ink-soft">{why}</p>
          </div>
          <AmazonButton product={product} variant="soft" className="max-md:col-start-2 max-md:w-fit" />
        </li>
      ))}
    </ul>
  );
}

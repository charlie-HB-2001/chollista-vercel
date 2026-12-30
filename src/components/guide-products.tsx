import Link from "next/link";
import type { ProductListing } from "@/lib/listing";
import { productPath } from "@/lib/site";
import { AmazonButton } from "./amazon-button";
import { ProductMedia } from "./product-media";

/** Productos de una guía. A diferencia de los listados, enseña siempre entero por qué se enlaza cada uno. */
export function GuideProducts({ items }: { items: { listing: ProductListing; why: string }[] }) {
  return (
    <ul className="filas-iguales filas max-w-3xl">
      {items.map(({ listing: { product }, why }) => (
        <li key={product.id} className="grid h-full grid-cols-[3rem_minmax(0,1fr)] content-between items-start gap-4 py-4 md:grid-cols-[3rem_minmax(0,1fr)_auto] md:content-center md:items-center">
          <ProductMedia product={product} variant="small" />
          <div className="min-w-0">
            <h3 className="text-body font-semibold [overflow-wrap:anywhere]">
              <Link href={productPath(product)} className="hover:text-accent-strong hover:underline">
                {product.name}
              </Link>
            </h3>
            {product.brand && <p className="text-caption text-muted">{product.brand}</p>}
            <p className={`text-label leading-6 text-ink-soft ${product.brand ? "mt-1" : "mt-2"}`}>{why}</p>
          </div>
          <AmazonButton product={product} variant="primary" className="max-md:col-span-full" />
        </li>
      ))}
    </ul>
  );
}

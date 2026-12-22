import Image from "next/image";
import type { PublicProduct } from "@/lib/types";
import { categoryTone } from "./category-icon";
import { ProductIcon } from "./product-icon";

/**
 * Marco de imagen del producto: la foto autorizada (API de Amazon o SiteStripe),
 * completa y sin deformar, o un icono de su tipo mientras no la haya.
 */
export function ProductMedia({ product, variant }: { product: PublicProduct; variant: "tile" | "photo" }) {
  const tile = variant === "tile";
  const tone = categoryTone(product.categoryId);
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-field ${product.image ? "bg-panel" : `${tone.soft} ${tone.text}`} ${
        tile ? "h-14 w-14" : "aspect-[4/3] w-full"
      }`}
    >
      {product.image ? (
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          // Amazon no permite guardar copias de sus imágenes: se sirven desde su servidor.
          unoptimized={product.image.source === "amazon_api" || product.image.source === "sitestripe"}
          sizes={tile ? "56px" : "(min-width: 1024px) 22vw, (min-width: 600px) 45vw, 100vw"}
          className={`object-contain ${tile ? "p-1" : "p-3"}`}
        />
      ) : (
        <ProductIcon productId={product.id} categoryId={product.categoryId} size={tile ? 26 : 44} strokeWidth={tile ? 1.5 : 1.25} />
      )}
    </div>
  );
}

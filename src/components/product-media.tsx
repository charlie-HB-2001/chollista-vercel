import Image from "next/image";
import type { PublicProduct } from "@/lib/types";
import { categoryTone } from "./category-icon";
import { ProductIcon } from "./product-icon";

/** Lado del recuadro o, con foto, marco 4:3. `photo-md` lo usa desde 768 px. */
const frames = {
  small: { box: "h-12 w-12 md:h-13 md:w-13", icon: "h-6 w-6", image: "p-1", sizes: "52px" },
  tile: { box: "h-14 w-14", icon: "h-6.5 w-6.5", image: "p-1", sizes: "56px" },
  large: { box: "h-14 w-14 md:h-18 md:w-18", icon: "h-6.5 w-6.5 md:h-8 md:w-8", image: "p-1", sizes: "72px" },
  photo: { box: "aspect-[4/3] w-full", icon: "h-11 w-11", image: "p-3", sizes: "(min-width: 1024px) 22vw, (min-width: 600px) 45vw, 100vw" },
  "photo-md": { box: "h-12 w-12 md:aspect-[4/3] md:h-auto md:w-full", icon: "h-6 w-6 md:h-11 md:w-11", image: "p-1 md:p-3", sizes: "(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 48px" },
};

/**
 * Marco de imagen del producto: la foto autorizada (API de Amazon o SiteStripe),
 * completa y sin deformar, o un icono de su tipo mientras no la haya.
 */
export function ProductMedia({ product, variant, className = "" }: { product: PublicProduct; variant: keyof typeof frames; className?: string }) {
  const frame = frames[variant];
  const tone = categoryTone(product.categoryId);
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-field ${product.image ? "bg-panel" : `${tone.soft} ${tone.text}`} ${frame.box} ${className}`}>
      {product.image ? (
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          // Amazon no permite guardar copias de sus imágenes: se sirven desde su servidor.
          unoptimized={product.image.source === "amazon_api" || product.image.source === "sitestripe"}
          sizes={frame.sizes}
          className={`object-contain ${frame.image}`}
        />
      ) : (
        <ProductIcon productId={product.id} categoryId={product.categoryId} className={frame.icon} />
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import { useState } from "react";
import type { PublicProduct } from "@/lib/types";
import { categoryTone } from "./category-icon";
import { ProductIcon } from "./product-icon";

/** Lado del recuadro o, con foto, marco 4:3. `photo-md` lo usa desde 768 px. */
const frames = {
  small: { box: "h-12 w-12 md:h-13 md:w-13", icon: "h-6 w-6", image: "p-1", sizes: "52px" },
  tile: { box: "h-14 w-14", icon: "h-6.5 w-6.5", image: "p-1", sizes: "56px" },
  large: { box: "h-16 w-16 md:h-25 md:w-25", icon: "h-7.5 w-7.5 md:h-11 md:w-11", image: "p-1", sizes: "100px" },
  photo: { box: "aspect-[4/3] w-full", icon: "h-11 w-11", image: "p-3", sizes: "(min-width: 1024px) 22vw, (min-width: 600px) 45vw, 100vw" },
  detail: { box: "w-full md:aspect-square md:h-auto md:max-h-96", icon: "h-12 w-12 md:h-24 md:w-24", image: "p-4", sizes: "(min-width: 1024px) 30vw, (min-width: 768px) 38vw, 100vw" },
  "photo-md": { box: "h-12 w-12 md:aspect-[4/3] md:h-auto md:w-full", icon: "h-6 w-6 md:h-11 md:w-11", image: "p-1 md:p-3", sizes: "(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 48px" },
};

/**
 * Marco de imagen del producto: la foto autorizada (API de Amazon o SiteStripe),
 * completa y sin deformar, o un icono de su tipo si no la hay o no se puede cargar.
 * El marco tiene siempre el mismo tamaño, así que nada se mueve al llegar la foto.
 * Con `eager` se pide enseguida: solo para la imagen principal de una página.
 */
export function ProductMedia({ product, variant, eager = false, className = "" }: { product: PublicProduct; variant: keyof typeof frames; eager?: boolean; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const image = product.image?.src === failedSrc ? null : product.image;
  const frame = frames[variant];
  // En móvil la foto principal merece más alto que un icono. Depende del dato, no de si ha fallado.
  const sizeByPhoto = variant === "detail" ? (product.image ? "h-60" : "h-20") : "";
  const tone = categoryTone(product.categoryId);
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-field ${image ? "bg-panel" : `${tone.soft} ${tone.text}`} ${frame.box} ${sizeByPhoto} ${className}`}>
      {image ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          // Amazon no permite guardar copias de sus imágenes: se sirven desde su servidor.
          unoptimized={image.source === "amazon_api" || image.source === "sitestripe"}
          sizes={frame.sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          onError={() => setFailedSrc(image.src)}
          className={`object-contain ${frame.image}`}
        />
      ) : (
        <ProductIcon productId={product.id} categoryId={product.categoryId} className={frame.icon} />
      )}
    </div>
  );
}

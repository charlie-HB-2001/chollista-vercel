import Image from "next/image";
import type { Product } from "@/lib/types";
import { CategoryIcon } from "./category-icon";

/**
 * Marco de imagen del producto. Mientras no haya una imagen autorizada
 * (API de Amazon o SiteStripe) muestra el icono de su categoría y la marca.
 */
export function ProductVisual({
  product,
  className = "aspect-[4/3]",
  sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 33vw, 100vw",
  compact = false,
  children,
}: {
  product: Product;
  className?: string;
  sizes?: string;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative overflow-hidden rounded-xl border border-line/70 bg-gradient-to-b from-[#f7f9fd] to-[#eef3fa] ${className}`}>
      {product.image ? (
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          sizes={sizes}
          className="object-contain p-4 mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : compact ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <CategoryIcon id={product.categoryId} size={22} strokeWidth={1.5} className="text-accent/80" />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-panel text-accent shadow-xs transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-105">
            <CategoryIcon id={product.categoryId} size={28} strokeWidth={1.4} />
          </span>
          {product.brand && (
            <span className="max-w-full truncate text-[0.72rem] font-medium uppercase tracking-[0.12em] text-muted">{product.brand}</span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

import { ArrowUpRight, Clock } from "lucide-react";
import { amazonLinkRel, publicProductUrl, storeOfProduct } from "@/lib/amazon";
import type { PublicProduct } from "@/lib/types";
import { buttonClass } from "./button";

/** Botón que lleva a la tienda del producto: Amazon, salvo que sea de otra. */
export function AmazonButton({
  product,
  short = false,
  variant = "soft",
  size,
  className = "",
}: {
  product: PublicProduct;
  /** En móvil solo dice el nombre de la tienda: el botón comparte línea con el del producto. */
  short?: boolean;
  variant?: "primary" | "soft";
  size?: "md" | "lg";
  className?: string;
}) {
  const href = publicProductUrl(product);
  const store = storeOfProduct(product);
  const label = `Ver en ${store}`;

  if (!href) {
    return (
      <span
        className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-subtle px-4 text-label font-medium text-muted md:h-10 ${className}`}
        title="Estamos verificando el enlace original de este producto."
      >
        <Clock size={16} strokeWidth={1.75} aria-hidden />
        {short ? "En revisión" : "Enlace en revisión"}
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      // Los enlaces de otras tiendas son siempre de afiliado.
      rel={product.offer ? "nofollow sponsored noopener" : amazonLinkRel()}
      // Lo lee AmazonClicks para sumar la pulsación.
      data-producto={product.slug}
      className={buttonClass({ variant, size, className })}
      aria-label={`${label}: ${product.name} (se abre en una pestaña nueva)`}
    >
      {short && <span className="max-w-24 truncate md:hidden">{store}</span>}
      <span className={short ? "max-md:hidden" : undefined}>{label}</span>
      <ArrowUpRight className={short ? "max-md:hidden" : undefined} size={size === "lg" ? 24 : 16} strokeWidth={1.75} aria-hidden />
    </a>
  );
}

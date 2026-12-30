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
  variant?: "primary" | "soft" | "soft-md-ghost";
  size?: "md" | "lg";
  className?: string;
}) {
  const href = publicProductUrl(product);
  const store = storeOfProduct(product);
  const label = `Ver en ${store}`;

  if (!href) {
    return (
      <span
        className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-control bg-subtle px-4 text-label font-medium text-muted md:h-10 ${className}`}
        title="Estamos verificando el enlace original de este producto."
      >
        <Clock size={15} strokeWidth={1.75} aria-hidden />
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
      <ArrowUpRight size={size === "lg" ? 20 : 16} strokeWidth={1.75} aria-hidden />
    </a>
  );
}

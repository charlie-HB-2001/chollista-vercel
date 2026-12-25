import { ArrowUpRight, Clock } from "lucide-react";
import { amazonLinkRel, publicProductUrl } from "@/lib/amazon";
import type { PublicProduct } from "@/lib/types";
import { buttonClass } from "./button";

export function AmazonButton({
  product,
  label = "Ver en Amazon",
  shortLabel,
  variant = "soft",
  className = "",
}: {
  product: PublicProduct;
  label?: string;
  /** Texto visible en móvil, donde el botón comparte línea con el nombre. */
  shortLabel?: string;
  variant?: "primary" | "soft" | "soft-md-ghost";
  className?: string;
}) {
  const href = publicProductUrl(product);

  if (!href) {
    return (
      <span
        className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-control bg-subtle px-4 text-label font-medium text-muted md:h-10 ${className}`}
        title="Estamos verificando el enlace original de este producto."
      >
        <Clock size={15} strokeWidth={1.75} aria-hidden />
        {shortLabel ? "En revisión" : "Enlace en revisión"}
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel={amazonLinkRel()}
      // Lo lee AmazonClicks para sumar la pulsación.
      data-producto={product.slug}
      className={buttonClass({ variant, className })}
      aria-label={`${label}: ${product.name} (se abre en una pestaña nueva)`}
    >
      {shortLabel && <span className="md:hidden">{shortLabel}</span>}
      <span className={shortLabel ? "max-md:hidden" : undefined}>{label}</span>
      <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
    </a>
  );
}

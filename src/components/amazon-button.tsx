import { ArrowUpRight, Clock } from "lucide-react";
import { amazonLinkRel, publicProductUrl } from "@/lib/amazon";
import type { PublicProduct } from "@/lib/types";
import { buttonClass } from "./button";

export function AmazonButton({
  product,
  label = "Ver en Amazon",
  variant = "soft",
  className = "",
}: {
  product: PublicProduct;
  label?: string;
  variant?: "primary" | "soft";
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
        Enlace en revisión
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel={amazonLinkRel()}
      className={buttonClass({ variant, className })}
      aria-label={`${label}: ${product.name} (se abre en una pestaña nueva)`}
    >
      {label}
      <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden />
    </a>
  );
}

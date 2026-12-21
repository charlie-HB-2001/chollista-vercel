import { ArrowUpRight, Clock } from "lucide-react";
import { amazonLinkRel, amazonProductUrl } from "@/lib/amazon";
import type { Product } from "@/lib/types";

export function AmazonButton({
  product,
  label = "Ver en Amazon",
  size = "md",
  className = "",
}: {
  product: Product;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const href = amazonProductUrl(product.asin);
  const base = `inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-[background-color,color,box-shadow] duration-200 ${
    size === "sm" ? "h-9 px-4 text-[0.84rem]" : "h-10 px-4 text-[0.9rem]"
  }`;

  if (!href) {
    return (
      <span className={`${base} cursor-not-allowed bg-subtle text-muted ${className}`} title="Estamos verificando el enlace original de este producto.">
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
      className={`${base} group/btn bg-accent-soft text-accent-strong hover:bg-accent hover:text-white hover:shadow-[0_6px_16px_-8px_rgb(47_111_184_/_0.7)] ${className}`}
      aria-label={`${label}: ${product.name} (se abre en una pestaña nueva)`}
    >
      {label}
      <ArrowUpRight size={16} strokeWidth={1.75} className="transition-transform duration-200 group-hover/btn:-translate-y-px group-hover/btn:translate-x-px" aria-hidden />
    </a>
  );
}

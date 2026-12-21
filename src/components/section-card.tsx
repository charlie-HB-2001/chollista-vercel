import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicProduct } from "@/lib/types";
import { ProductMedia } from "./product-media";

/** Acceso grande a Chollos o a Favoritos, con una muestra de sus productos. */
export function SectionCard({ href, title, text, count, icon, products }: { href: string; title: string; text: string; count: string; icon: React.ReactNode; products: PublicProduct[] }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-panel border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle sm:p-5"
    >
      <span className="flex items-center gap-2 text-heading font-semibold">
        <span className="text-accent">{icon}</span>
        {title}
      </span>
      <span className="mt-1 text-label text-muted">{text}</span>
      <span className="mt-4 flex gap-2 max-sm:hidden" aria-hidden>
        {products.map((p) => (
          <ProductMedia key={p.id} product={p} variant="tile" />
        ))}
      </span>
      <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-label font-medium text-accent-strong">
        <span className="tabular">{count}</span>
        <ArrowRight size={18} strokeWidth={1.75} className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

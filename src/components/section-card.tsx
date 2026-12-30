import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Acceso a una sección. Las principales (Chollos y Favoritos) llevan su número real de publicaciones y son
 * las más grandes; sin `count` es un acceso secundario, en una fila más baja.
 */
export function SectionCard({ href, title, text, count, icon: Icon }: { href: string; title: string; text: string; count?: number; icon: typeof ArrowRight }) {
  const main = count !== undefined;
  return (
    <Link
      href={href}
      className={`group flex h-full items-center rounded-card border border-line bg-panel transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle ${main ? "gap-4 relleno-4 md:relleno-6" : "min-h-26 gap-4 px-[calc(1rem-1px)] py-[calc(0.5rem-1px)] md:min-h-20 md:px-[calc(1.5rem-1px)]"}`}
    >
      <span className={`inline-flex shrink-0 items-center justify-center rounded-field bg-accent-soft text-accent-strong ${main ? "h-14 w-14 md:h-16 md:w-16" : "h-10 w-10"}`}>
        <Icon size={main ? 32 : 20} strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${main ? "text-heading" : "text-body"}`}>{title}</span>
        <span className={`block text-body text-muted ${main ? "mt-1" : ""}`}>{text}</span>
      </span>
      {main ? <span className="tabular text-body font-medium text-muted">{count}</span> : <ArrowRight size={20} strokeWidth={1.75} className="shrink-0 text-accent-strong transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />}
    </Link>
  );
}

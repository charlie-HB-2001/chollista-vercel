import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Acceso a una sección. En Chollos y Favoritos, con su número real de publicaciones. */
export function SectionCard({ href, title, text, count, icon }: { href: string; title: string; text: string; count?: number; icon: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex h-full items-center gap-3.5 rounded-card border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle"
    >
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-accent-soft text-accent-strong">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[1rem] font-semibold leading-snug">
          {title} {count !== undefined && <span className="tabular font-normal text-muted">{count}</span>}
        </span>
        <span className="block text-label text-muted">{text}</span>
      </span>
      <ArrowRight size={18} strokeWidth={1.75} className="shrink-0 text-accent-strong transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

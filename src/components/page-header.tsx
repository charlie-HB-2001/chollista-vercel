import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "./button";

const defaultTone = "bg-accent-soft text-accent-strong";

/** Icono de un título de página, con una sombra pequeña. */
export function HeaderIcon({ children, className = defaultTone }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-field shadow-icono ${className}`}>{children}</span>;
}

/** Título de página. Todos llevan icono: en las secciones, el mismo que en el menú. */
export function PageHeader({ title, description, icon, iconClassName }: { title: string; description?: React.ReactNode; icon: React.ReactNode; iconClassName?: string }) {
  return (
    <div className="mb-6">
      <div className="flex items-start gap-4">
        <HeaderIcon className={iconClassName}>{icon}</HeaderIcon>
        <h1 className="py-2 text-heading font-semibold">{title}</h1>
      </div>
      {description && <p className="mt-2 max-w-2xl text-body text-muted">{description}</p>}
    </div>
  );
}

export function SectionTitle({ title, count, href, linkLabel, shortLabel, icon }: { title: string; count?: number; href?: string; linkLabel?: string; /** Texto del enlace en móvil, para que el título quepa en una línea. */ shortLabel?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-4 flex min-h-12 items-center md:min-h-10 justify-between gap-4">
      <h2 className="flex items-center gap-2 text-heading font-semibold">
        {icon && <span className="text-accent">{icon}</span>}
        {title}
        {count !== undefined && <span className="tabular text-body font-normal text-muted">{count}</span>}
      </h2>
      {href && (
        <Link href={href} className={buttonClass({ variant: "soft" })}>
          {shortLabel && (
            <span className="md:hidden">
              {shortLabel}
              <span className="sr-only">: </span>
            </span>
          )}
          <span className={shortLabel ? "max-md:sr-only" : undefined}>{linkLabel}</span>
          <ArrowRight size={16} strokeWidth={1.75} className={shortLabel ? "max-md:hidden" : undefined} aria-hidden />
        </Link>
      )}
    </div>
  );
}

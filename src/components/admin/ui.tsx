import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import type { Tone } from "@/lib/admin/labels";
import { buttonClass } from "../button";
import { FilterSelects } from "./filter-selects";

const tones: Record<Tone, string> = {
  positive: "bg-positive-soft text-positive",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-subtle text-ink-soft",
};

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-medium ${tones[tone]}`}>{label}</span>;
}

export function AdminHeader({ title, description, back, action }: { title: string; description?: React.ReactNode; back?: { href: string; label: string }; action?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-label font-medium text-accent-strong hover:underline md:min-h-8">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-title font-semibold">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-body text-muted">{description}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Section({ title, description, children, className = "" }: { title: string; description?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-panel p-4 md:p-5 ${className}`}>
      <h2 className="text-body font-semibold">{title}</h2>
      {description && <p className="mt-1 text-label text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Notice({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <div className={`mb-5 rounded-card px-4 py-3 text-label ${tones[tone]}`}>{children}</div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card border border-dashed border-line-strong px-4 py-10 text-center text-label text-muted">{children}</p>;
}

/** Lista de registros: filas con contenido a la izquierda y estado o acciones a la derecha. */
export function Rows({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <ul aria-label={label} className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
      {children}
    </ul>
  );
}

export function RowItem({ mark, title, href, detail, badges, actions }: { /** Casilla para marcar la fila. */ mark?: React.ReactNode; title: React.ReactNode; href?: string; detail?: React.ReactNode; badges?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
      {/* Con casilla, texto y casilla van en la misma línea y toda su altura se puede pulsar. */}
      <div className="flex min-w-0 flex-1 items-start gap-1">
        {mark && <label className="-ml-3 flex size-11 shrink-0 items-center justify-center md:-my-2 md:self-center">{mark}</label>}
        <div className="min-w-0 flex-1">
          {href ? (
            <Link href={href} className="inline-flex min-h-11 items-center font-medium text-ink hover:text-accent-strong hover:underline md:min-h-0">
              {title}
            </Link>
          ) : (
            <p className="font-medium">{title}</p>
          )}
          {detail && <div className="text-caption text-muted">{detail}</div>}
        </div>
      </div>
      {/* En el móvil, estado y acciones comparten línea. */}
      {(badges || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 md:contents">
          {badges && <div className="flex flex-wrap gap-1.5 md:justify-end">{badges}</div>}
          {actions && <div className="flex flex-wrap items-start gap-2">{actions}</div>}
        </div>
      )}
    </li>
  );
}

export function Details({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-label sm:grid-cols-2">
      {items.map(([term, value]) => (
        <div key={term} className="min-w-0">
          <dt className="text-caption text-muted">{term}</dt>
          <dd className="break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

const fieldClass = "h-11 rounded-control border border-line-field bg-panel px-3 text-base text-ink md:h-10 md:text-label";

/** Buscador y filtros de un listado. Es un formulario GET: el filtro queda en la dirección. */
export function Filters({ action, query, placeholder, selects = [] }: { action: string; query?: string; placeholder?: string; selects?: { name: string; label: string; value: string; all?: string; options: { value: string; label: string }[] }[] }) {
  const fields = selects.map((s) => (
    <label key={s.name} className="min-w-0 max-w-full">
      <span className="sr-only">{s.label}</span>
      <select name={s.name} defaultValue={s.value} className={`w-full max-w-full ${fieldClass}`}>
        <option value="">{s.all ?? `${s.label}: todo`}</option>
        {s.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  ));
  return (
    <form action={action} role="search" className="mb-4 flex flex-wrap items-end gap-2">
      {query !== undefined && (
        <label className="min-w-0 flex-[1_1_100%] md:min-w-52 md:flex-1">
          <span className="sr-only">Buscar</span>
          <input type="search" name="q" defaultValue={query} placeholder={placeholder} className={`w-full ${fieldClass}`} />
        </label>
      )}
      {/* Con un solo desplegable no compensa esconderlo. */}
      {selects.length > 1 ? <FilterSelects active={selects.filter((s) => s.value).length}>{fields}</FilterSelects> : fields}
      <button type="submit" className={buttonClass({ variant: "soft" })}>
        <Search size={16} strokeWidth={1.75} aria-hidden />
        Filtrar
      </button>
    </form>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3">
      {page > 1 ? <Link href={href(page - 1)} className={buttonClass({ variant: "outline", size: "sm" })}>Anterior</Link> : <span />}
      <span className="text-label text-muted">Página {page} de {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={buttonClass({ variant: "outline", size: "sm" })}>Siguiente</Link> : <span />}
    </nav>
  );
}

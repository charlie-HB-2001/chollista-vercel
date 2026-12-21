import Link from "next/link";
import { ArrowRight, ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import type { ViewMode } from "@/lib/deal-filters";

export function PageHeader({ title, description, icon, actions }: { title: string; description?: React.ReactNode; icon?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="flex items-start gap-3.5">
        {icon && (
          <span className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-accent shadow-xs">
            {icon}
          </span>
        )}
        <div>
          <h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.02em] md:text-[1.85rem]">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-[0.94rem] leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}

export function SectionTitle({ title, count, href, linkLabel }: { title: string; count?: number; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-baseline gap-2 text-[1.08rem] font-semibold tracking-[-0.01em]">
        {title}
        {count !== undefined && <span className="tabular text-sm font-normal text-muted">{count}</span>}
      </h2>
      {href && (
        <Link href={href} className="group inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent-soft">
          {linkLabel}
          <ArrowRight size={15} strokeWidth={1.75} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <label className="group relative block">
      <span className="sr-only">{label}</span>
      <Search size={19} strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className="h-12 w-full rounded-full border border-transparent bg-field pl-12 pr-11 text-[0.97rem] text-ink placeholder:text-muted transition-[background-color,box-shadow,border-color] duration-200 hover:bg-[#e2e9f3] focus:border-line focus:bg-panel focus:shadow-pop focus:outline-none md:h-[3.25rem]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-subtle hover:text-ink"
          aria-label="Borrar búsqueda"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      )}
    </label>
  );
}

export function Chip({ active, onClick, children, icon }: { active: boolean; onClick: () => void; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.86rem] font-medium transition-[background-color,border-color,color] duration-150 ${
        active
          ? "border-transparent bg-accent-soft text-accent-strong"
          : "border-line bg-panel text-ink-soft hover:border-line-strong hover:bg-accent-softer hover:text-ink"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export function SelectMenu<T extends string>({
  value,
  onChange,
  options,
  label,
  icon,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  icon?: React.ReactNode;
}) {
  const active = value !== options[0].value;
  return (
    <label
      className={`relative inline-flex h-9 shrink-0 items-center rounded-full border transition-colors ${
        active ? "border-transparent bg-accent-soft text-accent-strong" : "border-line bg-panel text-ink-soft hover:border-line-strong"
      }`}
    >
      <span className="sr-only">{label}</span>
      {icon && <span className="pointer-events-none absolute left-3 flex">{icon}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={`h-full cursor-pointer appearance-none rounded-full bg-transparent pr-8 text-[0.86rem] font-medium focus:outline-none ${icon ? "pl-8" : "pl-3.5"}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} strokeWidth={1.75} className="pointer-events-none absolute right-2.5" aria-hidden />
    </label>
  );
}

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const btn = (mode: ViewMode, Icon: typeof List, label: string) => (
    <button
      type="button"
      aria-pressed={value === mode}
      aria-label={label}
      title={label}
      onClick={() => onChange(mode)}
      className={`inline-flex h-full w-10 items-center justify-center transition-colors ${
        value === mode ? "bg-accent-soft text-accent-strong" : "text-ink-soft hover:bg-subtle hover:text-ink"
      }`}
    >
      <Icon size={17} strokeWidth={1.75} aria-hidden />
    </button>
  );
  return (
    <div role="group" aria-label="Vista" className="inline-flex h-9 shrink-0 divide-x divide-line overflow-hidden rounded-full border border-line bg-panel">
      {btn("list", List, "Vista de lista")}
      {btn("grid", LayoutGrid, "Vista de cuadrícula")}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex animate-fade-up flex-col items-center rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-16 text-center md:py-20">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Search size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <p className="mt-4 text-lg font-semibold tracking-[-0.01em]">{title}</p>
      <p className="mt-1.5 max-w-sm text-[0.92rem] leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

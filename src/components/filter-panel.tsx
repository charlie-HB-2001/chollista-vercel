"use client";

import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import { categoryGroups, type GroupId } from "@/data/category-groups";
import type { ViewMode } from "@/lib/deal-filters";
import { buttonClass } from "./button";
import { GroupIcon } from "./category-icon";

export function FilterChip({ active, onClick, children, icon }: { active: boolean; onClick: () => void; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control border px-3 text-label font-medium transition-colors duration-150 ${
        active ? "border-accent bg-accent-soft text-accent-strong" : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink active:bg-subtle"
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
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  const active = value !== options[0].value;
  return (
    <label className="relative inline-flex shrink-0 items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={`h-10 cursor-pointer appearance-none rounded-control border pl-3 pr-8 text-label font-medium transition-colors ${
          active ? "border-accent bg-accent-soft text-accent-strong" : "border-line bg-panel text-ink-soft hover:border-line-strong"
        }`}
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

function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const button = (mode: ViewMode, Icon: typeof List, label: string) => (
    <button
      type="button"
      aria-pressed={value === mode}
      aria-label={label}
      title={label}
      onClick={() => onChange(mode)}
      className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
        value === mode ? "bg-panel text-accent-strong shadow-xs" : "text-muted hover:text-ink"
      }`}
    >
      <Icon size={17} strokeWidth={1.75} aria-hidden />
    </button>
  );
  return (
    <div role="group" aria-label="Vista" className="inline-flex h-10 shrink-0 items-center gap-0.5 rounded-control bg-field p-1">
      {button("grid", LayoutGrid, "Vista de cuadrícula")}
      {button("list", List, "Vista de lista")}
    </div>
  );
}

interface FilterPanelProps {
  query: string;
  onQuery: (v: string) => void;
  searchLabel: string;
  placeholder: string;
  group: GroupId | "all";
  onGroup: (v: GroupId | "all") => void;
  counts: Partial<Record<GroupId, number>>;
  view: ViewMode;
  onView: (v: ViewMode) => void;
  /** Texto del recuento, p. ej. «43 productos». */
  resultText: string;
  /** Solo si hay filtros activos. */
  onClear?: () => void;
  /** Menús adicionales (orden, precio, descuento). */
  children?: React.ReactNode;
}

/** Buscador del listado, categorías y vista, en un solo bloque. */
export function FilterPanel({ query, onQuery, searchLabel, placeholder, group, onGroup, counts, view, onView, resultText, onClear, children }: FilterPanelProps) {
  return (
    <section aria-label="Filtros" className="rounded-panel border border-line bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">{searchLabel}</span>
          <Search size={17} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="search"
            className="h-10 w-full text-ellipsis rounded-control border border-transparent bg-field pl-9.5 pr-10 text-base text-ink transition-colors placeholder:text-muted hover:border-line-strong focus:bg-panel md:text-label"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
              aria-label="Borrar búsqueda"
            >
              <X size={16} strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </label>
        {children && <div className="no-scrollbar -mx-3 flex max-w-[calc(100%+1.5rem)] gap-2 overflow-x-auto px-3 py-1 md:mx-0 md:px-0">{children}</div>}
        <div className="flex items-center justify-between gap-2 max-md:w-full md:gap-3 md:pl-1">
          {onClear && (
            <button type="button" onClick={onClear} className={buttonClass({ variant: "ghost", size: "sm", className: "max-md:order-2 max-md:ml-auto" })}>
              Limpiar filtros
            </button>
          )}
          <p className="tabular whitespace-nowrap text-label text-muted" aria-live="polite">
            {resultText}
          </p>
          <div className="max-md:order-3">
            <ViewToggle value={view} onChange={onView} />
          </div>
        </div>
      </div>

      <div role="group" aria-label="Filtrar por categoría" className="no-scrollbar -mx-3 -mb-1 mt-1 flex gap-2 overflow-x-auto px-3 py-1 md:flex-wrap">
        <FilterChip active={group === "all"} onClick={() => onGroup("all")}>
          Todas las categorías
        </FilterChip>
        {categoryGroups.map((g) => (
          <FilterChip key={g.id} active={group === g.id} onClick={() => onGroup(g.id)} icon={<GroupIcon id={g.id} size={15} />}>
            {g.name}
            <span className="tabular text-caption font-normal">{counts[g.id] ?? 0}</span>
          </FilterChip>
        ))}
      </div>
    </section>
  );
}

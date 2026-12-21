"use client";

import { useState } from "react";
import { ChevronDown, LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { categoryGroups, type GroupId } from "@/data/category-groups";
import type { ViewMode } from "@/lib/deal-filters";
import { buttonClass, iconButtonClass } from "./button";
import { GroupIcon } from "./category-icon";
import { Modal } from "./modal";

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

/** Menú de un filtro. La primera opción es la que no filtra. */
export interface FilterMenu {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}

/** Crea un menú comprobando que el valor y las opciones son del mismo tipo. */
export function filterMenu<T extends string>(label: string, value: T, options: { value: T; label: string }[], onChange: (v: T) => void): FilterMenu {
  return { label, value, options, onChange: (v) => onChange(v as T) };
}

const isActive = (m: FilterMenu) => m.value !== m.options[0].value;

/** Con `block` ocupa todo el ancho y la etiqueta queda a la vista. */
function SelectMenu({ menu, block = false }: { menu: FilterMenu; block?: boolean }) {
  const { label, value, options, onChange } = menu;
  const active = isActive(menu);
  const select = (
    <span className={`relative items-center ${block ? "mt-1.5 flex" : "inline-flex"}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${block ? "h-12 w-full text-base" : "h-10 text-label"} cursor-pointer appearance-none rounded-control border pl-3 pr-8 font-medium transition-colors ${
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
    </span>
  );
  return (
    <label className={block ? "block" : "inline-flex shrink-0"}>
      <span className={block ? "text-label font-medium text-ink-soft" : "sr-only"}>{label}</span>
      {select}
    </label>
  );
}

/** En móvil, los menús se abren en un panel desde la parte inferior. */
function MobileFilters({ menus, resultText, onClear }: { menus: FilterMenu[]; resultText: string; onClear?: () => void }) {
  const [open, setOpen] = useState(false);
  const active = menus.filter(isActive).length;
  const close = () => setOpen(false);
  return (
    <div className="md:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={buttonClass({ variant: active ? "soft" : "outline" })}>
        <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
        Filtros
        {active > 0 && (
          <span className="tabular">
            ({active}
            <span className="sr-only"> {active === 1 ? "activo" : "activos"}</span>)
          </span>
        )}
      </button>
      <Modal open={open} onClose={close} label="Orden y filtros" className="mx-0 mb-0 mt-auto w-full rounded-t-panel bg-panel md:hidden">
        <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-heading font-semibold">Orden y filtros</h2>
            <button type="button" data-autofocus onClick={close} aria-label="Cerrar filtros" className={iconButtonClass}>
              <X size={18} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <div className="space-y-4">
            {menus.map((m) => (
              <SelectMenu key={m.label} menu={m} block />
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            {onClear && (
              <button type="button" onClick={onClear} className={buttonClass({ variant: "outline", className: "flex-1" })}>
                Limpiar filtros
              </button>
            )}
            <button type="button" onClick={close} className={buttonClass({ className: "flex-1" })}>
              Ver {resultText}
            </button>
          </div>
        </div>
      </Modal>
    </div>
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
  /** Menús adicionales (orden, precio, descuento, estado). */
  menus?: FilterMenu[];
  /** Buscador grande, en su propia fila. */
  prominent?: boolean;
}

/** Buscador del listado, categorías y vista, en un solo bloque. */
export function FilterPanel({ query, onQuery, searchLabel, placeholder, group, onGroup, counts, view, onView, resultText, onClear, menus = [], prominent = false }: FilterPanelProps) {
  return (
    <section aria-label="Filtros" className="rounded-panel border border-line bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className={`relative min-w-0 flex-1 ${prominent ? "basis-full" : "basis-64"}`}>
          <span className="sr-only">{searchLabel}</span>
          <Search size={prominent ? 20 : 17} strokeWidth={1.75} className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted ${prominent ? "left-4" : "left-3"}`} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="search"
            className={`w-full text-ellipsis rounded-control border bg-field text-base text-ink transition-colors placeholder:text-muted hover:border-line-strong focus:bg-panel ${
              prominent ? "h-13 border-line pl-12 pr-13" : "h-10 border-transparent pl-9.5 pr-10 md:text-label"
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              className={`absolute inline-flex items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink ${prominent ? "right-1.5 top-1.5 h-10 w-10" : "right-1 top-1 h-8 w-8"}`}
              aria-label="Borrar búsqueda"
            >
              <X size={16} strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </label>
        {menus.length > 0 && (
          <>
            <div className="hidden flex-wrap gap-2 md:flex">
              {menus.map((m) => (
                <SelectMenu key={m.label} menu={m} />
              ))}
            </div>
            <MobileFilters menus={menus} resultText={resultText} onClear={onClear} />
          </>
        )}
        <div className={`flex items-center justify-between gap-2 md:gap-3 md:pl-1 ${prominent ? "ml-auto" : "max-md:w-full"}`}>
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

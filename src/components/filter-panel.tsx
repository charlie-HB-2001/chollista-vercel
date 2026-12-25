"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { categoryGroups, UNGROUPED, type GroupChoice } from "@/data/category-groups";
import type { GroupCounts } from "@/lib/category-counts";
import type { ViewMode } from "@/lib/deal-filters";
import { buttonClass, iconButtonClass } from "./button";
import { CategoryIcon, GroupIcon, groupTone } from "./category-icon";
import { Modal } from "./modal";

export function FilterChip({ active, onClick, children, count, icon }: { active: boolean; onClick: () => void; children: React.ReactNode; count: number; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-label font-medium transition-colors duration-150 md:h-9 ${
        active ? "border-ink bg-ink text-white" : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink active:bg-subtle"
      }`}
    >
      {icon}
      {children}
      <span className={`tabular text-caption font-normal ${active ? "text-white/85" : "text-muted"}`}>{count}</span>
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
        className={`${block ? "h-12 w-full text-base" : "h-11 text-base md:h-10 md:text-label"} cursor-pointer appearance-none rounded-control border pl-3 pr-8 font-medium transition-colors ${
          active ? "border-accent bg-accent-soft text-accent-strong" : "border-line-field bg-panel text-ink-soft hover:border-ink-soft"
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

/** En móvil no aparece: los listados ya son filas. */
function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const button = (mode: ViewMode, Icon: typeof List, label: string) => (
    <button
      type="button"
      aria-pressed={value === mode}
      aria-label={label}
      title={label}
      onClick={() => onChange(mode)}
      className={`inline-flex h-8 w-10 items-center justify-center rounded-lg transition-colors ${
        value === mode ? "bg-panel text-accent-strong shadow-xs" : "text-muted hover:text-ink"
      }`}
    >
      <Icon size={17} strokeWidth={1.75} aria-hidden />
    </button>
  );
  return (
    <div role="group" aria-label="Vista" className="hidden h-10 shrink-0 items-center gap-0.5 rounded-control bg-subtle p-1 md:inline-flex">
      {button("grid", LayoutGrid, "Vista de cuadrícula")}
      {button("list", List, "Vista de lista")}
    </div>
  );
}

function GroupChips({ value, onChange, counts }: NonNullable<FilterPanelProps["groups"]>) {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const ungrouped = counts[UNGROUPED] ?? 0;
  const ref = useRef<HTMLDivElement>(null);
  // En móvil la fila se desplaza: la categoría elegida tiene que quedar a la vista.
  useEffect(() => {
    const row = ref.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chip) row.scrollLeft = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [value]);
  return (
    <div ref={ref} role="group" aria-label="Filtrar por categoría" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0">
      <FilterChip active={value === "all"} onClick={() => onChange("all")} count={total}>
        Todas
      </FilterChip>
      {categoryGroups.map((g) => (
        <FilterChip key={g.id} active={value === g.id} onClick={() => onChange(g.id)} count={counts[g.id] ?? 0} icon={<GroupIcon id={g.id} size={16} className={value === g.id ? "" : groupTone[g.id].text} />}>
          {g.name}
        </FilterChip>
      ))}
      {(ungrouped > 0 || value === UNGROUPED) && (
        <FilterChip active={value === UNGROUPED} onClick={() => onChange(UNGROUPED)} count={ungrouped} icon={<CategoryIcon id="otros" size={16} />}>
          Otros
        </FilterChip>
      )}
    </div>
  );
}

interface FilterPanelProps {
  /** Filtro por categoría. No lo llevan las páginas de una sola categoría. */
  groups?: { value: GroupChoice; onChange: (v: GroupChoice) => void; counts: GroupCounts };
  view: ViewMode;
  onView: (v: ViewMode) => void;
  /** Texto del recuento, p. ej. «43 productos». */
  resultText: string;
  /** Solo si hay filtros activos. */
  onClear?: () => void;
  /** Menús adicionales (orden, precio, descuento, estado). */
  menus?: FilterMenu[];
}

/** Categorías, recuento, menús y vista de un listado. El buscador está en la cabecera. */
export function FilterPanel({ groups, view, onView, resultText, onClear, menus = [] }: FilterPanelProps) {
  // Un menú con una sola opción no filtra nada: se muestra como texto.
  const choices = menus.filter((m) => m.options.length > 1);
  // Con un único menú no hace falta abrir el panel de móvil.
  const single = menus.length === 1;
  const fixed = menus.filter((m) => m.options.length === 1);
  return (
    <section aria-label="Filtros" className="border-b border-line pb-4">
      {groups && <GroupChips {...groups} />}
      <div className={`flex flex-wrap items-center gap-2 md:gap-2.5 ${groups ? "mt-3" : ""}`}>
        <p className="tabular mr-auto whitespace-nowrap text-label font-semibold" aria-live="polite">
          {resultText}
        </p>
        {onClear && (
          <button type="button" onClick={onClear} className={buttonClass({ variant: "ghost", className: "max-md:order-last max-md:w-full" })}>
            <X size={16} strokeWidth={1.75} aria-hidden />
            Limpiar filtros
          </button>
        )}
        {fixed.map((m) => (
          <p key={m.label} className="text-label text-muted max-md:hidden">
            <span className="sr-only">{m.label}: </span>
            {m.options[0].label}
          </p>
        ))}
        {choices.length > 0 && (
          <>
            <div className={`flex-wrap gap-2 md:flex ${single ? "flex" : "hidden"}`}>
              {choices.map((m) => (
                <SelectMenu key={m.label} menu={m} />
              ))}
            </div>
            {!single && <MobileFilters menus={choices} resultText={resultText} onClear={onClear} />}
          </>
        )}
        <ViewToggle value={view} onChange={onView} />
      </div>
    </section>
  );
}

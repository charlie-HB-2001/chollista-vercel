"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { matchesQuery } from "@/lib/deal-filters";
import type { SearchItem } from "@/lib/search-index";
import type { CategoryId } from "@/lib/types";
import { CategoryIcon } from "./category-icon";

type Option = { key: string; href: string; label: string; sub: string; kind: "deal" | "favorite" | "all"; item?: SearchItem };

export function GlobalSearch({ index, autoFocus = false, onDone }: { index: SearchItem[]; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // «/» o Ctrl/⌘+K enfocan el buscador.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable;
      if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const options = useMemo<Option[]>(() => {
    const q = query.trim();
    if (!q) return [];
    const hits = index.filter((i) => matchesQuery(i.searchText, q));
    const deals = hits.filter((h) => h.kind === "deal").slice(0, 4);
    const favs = hits.filter((h) => h.kind === "favorite").slice(0, 5);
    const enc = encodeURIComponent(q);
    return [
      ...deals.map((d) => ({ key: d.id, kind: "deal" as const, href: `/chollos?q=${encodeURIComponent(d.title)}`, label: d.title, sub: d.category, item: d })),
      ...favs.map((f) => ({ key: f.id, kind: "favorite" as const, href: `/favoritos?q=${encodeURIComponent(f.title)}`, label: f.title, sub: [f.brand, f.category].filter(Boolean).join(" · "), item: f })),
      { key: "all-deals", kind: "all" as const, href: `/chollos?q=${enc}`, label: `Buscar «${q}» en Chollos`, sub: "" },
      { key: "all-favs", kind: "all" as const, href: `/favoritos?q=${enc}`, label: `Buscar «${q}» en Favoritos`, sub: "" },
    ];
  }, [index, query]);

  const open = focused && query.trim() !== "";
  const go = (href: string) => {
    router.push(href);
    setFocused(false);
    inputRef.current?.blur();
    onDone?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); const o = options[active]; if (o) go(o.href); }
    else if (e.key === "Escape") { setQuery(""); inputRef.current?.blur(); }
  };

  const hasResults = options.some((o) => o.kind !== "all");
  const group = (kind: "deal" | "favorite", title: string) => {
    const rows = options.map((o, i) => ({ o, i })).filter(({ o }) => o.kind === kind);
    if (!rows.length) return null;
    return (
      <div className="py-1.5">
        <p className="px-4 pb-1 pt-1.5 text-[0.7rem] font-medium uppercase tracking-[0.08em] text-muted">{title}</p>
        {rows.map(({ o, i }) => (
          <Link
            key={o.key}
            id={`${listId}-${i}`}
            href={o.href}
            role="option"
            aria-selected={active === i}
            onMouseEnter={() => setActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => { e.preventDefault(); go(o.href); }}
            className={`mx-1.5 flex items-center gap-3 rounded-lg px-2.5 py-2 ${active === i ? "bg-accent-softer" : ""}`}
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-[#f4f7fc] text-accent">
              <CategoryIcon id={o.item!.categoryId as CategoryId} size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.9rem] font-medium text-ink">{o.label}</span>
              <span className="block truncate text-[0.76rem] text-muted">{o.sub}</span>
            </span>
            {o.item?.price != null && (
              <span className="text-right text-ink-soft">
                <span className="tabular block text-[0.85rem] font-medium">{formatPrice(o.item.price)}</span>
                {!o.item.priceChecked && <span className="block text-[0.72rem]">sin verificar</span>}
              </span>
            )}
            {active === i && <CornerDownLeft size={14} strokeWidth={1.75} className="text-muted" aria-hidden />}
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="relative w-full">
      <div className="group relative">
        <Search size={19} strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          aria-label="Buscar productos, marcas y ofertas"
          placeholder="Buscar productos, marcas y ofertas"
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          className={`h-12 w-full border border-transparent bg-field pl-12 pr-20 text-[0.97rem] text-ink placeholder:text-muted transition-[background-color,box-shadow,border-radius] duration-200 hover:bg-[#e2e9f3] focus:bg-panel focus:outline-none ${
            open ? "rounded-t-[1.5rem] rounded-b-none bg-panel shadow-pop" : "rounded-full focus:shadow-pop"
          }`}
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {query ? (
            <button type="button" aria-label="Borrar búsqueda" onMouseDown={(e) => e.preventDefault()} onClick={() => setQuery("")} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-subtle hover:text-ink">
              <X size={16} strokeWidth={1.75} />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-line-strong bg-panel px-1.5 py-0.5 font-sans text-[0.72rem] text-muted md:inline-block">/</kbd>
          )}
        </div>
      </div>

      {open && (
        <div id={listId} role="listbox" aria-label="Resultados" className="absolute inset-x-0 top-full z-50 max-h-[70vh] animate-pop-in overflow-y-auto rounded-b-[1.5rem] border-t border-line bg-panel pb-2 shadow-pop">
          {!hasResults && <p className="px-5 py-4 text-[0.9rem] text-muted">Sin coincidencias directas.</p>}
          {group("deal", "Chollos")}
          {group("favorite", "Favoritos")}
          <div className="mx-1.5 border-t border-line pt-1.5">
            {options.map((o, i) =>
              o.kind === "all" ? (
                <Link
                  key={o.key}
                  id={`${listId}-${i}`}
                  href={o.href}
                  role="option"
                  aria-selected={active === i}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => { e.preventDefault(); go(o.href); }}
                  className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-[0.88rem] text-ink-soft ${active === i ? "bg-accent-softer text-ink" : ""}`}
                >
                  <Search size={15} strokeWidth={1.75} className="ml-2 text-muted" aria-hidden />
                  <span className="flex-1">{o.label}</span>
                  <ArrowRight size={14} strokeWidth={1.75} className="text-muted" aria-hidden />
                </Link>
              ) : null,
            )}
          </div>
        </div>
      )}
    </div>
  );
}

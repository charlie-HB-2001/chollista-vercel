"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { X } from "lucide-react";
import { SearchField, shortcutHint } from "./search-field";
import { useSearchShortcut } from "./use-search-shortcut";
import { URL_DELAY_MS, useUrlFilters, type UrlFilterCodec } from "./use-url-filters";

/** Solo toca `q`: el resto de filtros de la dirección son del listado. */
const codec: UrlFilterCodec<string> = {
  fromParams: (params) => params.get("q") ?? "",
  toParams: (query, current) => {
    const params = new URLSearchParams(current);
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    return params;
  },
};
const PLACEHOLDER = "Buscar productos, marcas o categorías…";

/** El mismo campo, sin texto, mientras se lee la dirección. */
export function SectionSearchFallback({ section }: { section: string }) {
  return <SearchField value="" onValue={() => {}} readOnly aria-label={`Buscar en ${section}`} placeholder={PLACEHOLDER} hint={shortcutHint} />;
}

/**
 * Buscador de Chollos o de Favoritos en la cabecera. Escribe `q` en la
 * dirección, de donde lo lee el listado de la página, y sigue los cambios que
 * vienen de fuera: «Limpiar filtros», atrás y adelante.
 */
export function SectionSearch({ section, onLeave }: { section: string; onLeave: () => void }) {
  const { filters: value, update } = useUrlFilters(useSearchParams().toString(), codec);
  const inputRef = useRef<HTMLInputElement>(null);
  useSearchShortcut(inputRef);
  const change = (v: string) => update(v, v ? URL_DELAY_MS : 0);

  return (
    <SearchField
      ref={inputRef}
      value={value}
      onValue={change}
      // Sin esperas: quien sale del campo puede estar pulsando otro filtro.
      onBlur={() => update(value)}
      onKeyDown={(e) => {
        // En móvil, «Buscar» esconde el teclado para ver los resultados.
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") change("");
      }}
      aria-label={`Buscar en ${section}`}
      placeholder={PLACEHOLDER}
      hint={shortcutHint}
      leading={
        <button
          type="button"
          onClick={onLeave}
          aria-label={`Buscando en ${section}. Buscar en toda la web`}
          title="Buscar en toda la web"
          className="relative inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-accent-soft after:absolute after:-inset-x-1 after:-inset-y-1.5 pl-2 pr-1.5 text-caption font-semibold text-accent-strong transition-colors hover:bg-active"
        >
          <span>
            <span className="max-md:hidden">En </span>
            {section}
          </span>
          <X size={14} strokeWidth={2} aria-hidden />
        </button>
      }
    />
  );
}

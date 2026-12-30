"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { matchesFilter, type HeroFilter, type HeroWidgets } from "@/lib/hero";
import { SearchBar } from "../search-bar";
import { CouponWidget, ProductWidget } from "./hero-cards";
import { useParallax } from "./use-parallax";

const filters: { id: HeroFilter; label: string; empty: string }[] = [
  { id: "todo", label: "Todo", empty: "" },
  { id: "flash", label: "Flash", empty: "Ahora mismo no hay ningún chollo flash." },
  { id: "minimos", label: "Mínimos", empty: "Ahora mismo no hay ningún mínimo histórico confirmado." },
];

/**
 * Portada: titular y controles arriba y, debajo, cuatro tarjetas escalonadas.
 * Tres capas de profundidad (`data-depth`): manchas de color, retícula de puntos y tarjetas, que van a dos distancias.
 */
export function Hero({ widgets, activeDeals }: { widgets: HeroWidgets; activeDeals: number }) {
  const root = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [filter, setFilter] = useState<HeroFilter>("todo");
  useParallax(root);

  const cards = [
    { id: "flash", card: widgets.flash, depth: 26, step: "", body: widgets.flash && <ProductWidget card={widgets.flash} main /> },
    { id: "low", card: widgets.low, depth: 14, step: "@min-[60rem]/tablero:mt-10", body: widgets.low && <ProductWidget card={widgets.low} /> },
    { id: "coupon", card: widgets.coupon, depth: 26, step: "@min-[60rem]/tablero:mt-2", body: <CouponWidget coupon={widgets.coupon.coupon} /> },
    { id: "top", card: widgets.top, depth: 14, step: "@min-[60rem]/tablero:mt-12", body: widgets.top && <ProductWidget card={widgets.top} /> },
  ].flatMap(({ card, ...rest }) => (card ? [{ ...rest, on: matchesFilter(card, filter), card }] : []));

  const choose = (id: HeroFilter) => {
    setFilter(id);
    // En el carrusel del móvil, la tarjeta resaltada puede estar fuera de la vista.
    const list = row.current;
    const first = cards.findIndex(({ card }) => matchesFilter(card, id));
    if (!list || first < 0 || list.scrollWidth <= list.clientWidth) return;
    const item = list.children[first] as HTMLElement;
    list.scrollTo({ left: item.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section ref={root} aria-labelledby="titulo-portada" className="tablero relative z-10 -mx-6 -mt-6 mb-6 px-6 pb-10 pt-8 md:pt-10">
      <div className="tablero-fondo" aria-hidden>
        <div data-depth={4} className="tablero-capa">
          <span className="tablero-mancha tablero-mancha-a" />
          <span className="tablero-mancha tablero-mancha-b" />
          <span className="tablero-mancha tablero-mancha-c" />
        </div>
        <div data-depth={8} className="tablero-capa tablero-puntos" />
      </div>

      <div className="relative z-20 mx-auto max-w-4xl text-center">
        <p className="tablero-pildora inline-flex min-h-8 items-center gap-2 rounded-full px-4 text-caption font-semibold text-logo">
          <span className="h-2 w-2 rounded-full bg-logo-azul-2" aria-hidden />
          {activeDeals === 1 ? "1 chollo activo ahora" : `${activeDeals} chollos activos ahora`}
        </p>
        <h1 id="titulo-portada" className="mt-4 text-balance text-display font-semibold text-logo">
          Tu tablero panorámico de <span className="tablero-degradado">chollos</span>
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-balance text-body text-logo-suave">Ofertas puntuales y una selección estable de productos de Amazon España.</p>

        <div className="neu-base mt-6 flex flex-col gap-4 rounded-panel p-4 md:flex-row md:items-center">
          <div className="hidden min-w-0 flex-1 text-left md:block">
            <SearchBar inset />
          </div>
          <div role="group" aria-label="Resaltar tarjetas" className="flex shrink-0 justify-center gap-2">
            {filters.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => choose(f.id)} className="neu-boton h-12 flex-1 rounded-field px-4 text-caption font-semibold md:flex-none">
                {f.label}
              </button>
            ))}
          </div>
          <Link href="/chollos" className="neu-principal inline-flex h-12 shrink-0 items-center justify-center rounded-field px-6 text-body font-semibold text-white">
            Explorar chollos
          </Link>
        </div>
        <p role="status" className="mt-2 min-h-6 text-caption text-logo-suave">
          {cards.some((c) => c.on) ? "" : filters.find((f) => f.id === filter)!.empty}
        </p>
      </div>

      <div className="@container/tablero relative z-10">
        <ul ref={row} aria-label="Destacados" className="tablero-fila">
          {cards.map(({ id, depth, step, on, body }) => (
            <li key={id} data-depth={depth} className={`tablero-hueco ${step}`}>
              <article data-tarjeta={id} data-estado={filter === "todo" ? undefined : on ? "resaltada" : "atenuada"} className="tablero-cristal @container/tarjeta relative flex min-h-48 flex-col rounded-panel p-4">
                {body}
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

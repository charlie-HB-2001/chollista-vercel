"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "./button";
import { ProductGrid } from "./product-grid";

const STEP = 48;

/** Listado largo por partes. Al ampliar, el foco pasa al primer producto nuevo. Con otra `key` vuelve a empezar. */
export function LimitedGrid({ items, first = STEP, ...grid }: React.ComponentProps<typeof ProductGrid> & { first?: number }) {
  const [shown, setShown] = useState(first);
  const ref = useRef<HTMLDivElement>(null);
  const left = items.length - shown;
  const more = () => {
    flushSync(() => setShown(shown + STEP));
    ref.current?.querySelectorAll("li")[shown]?.querySelector("a")?.focus();
  };
  return (
    <div ref={ref}>
      <ProductGrid items={items.slice(0, shown)} {...grid} />
      {left > 0 && (
        <button type="button" onClick={more} className={buttonClass({ variant: "outline", className: "mx-auto mt-5 flex" })}>
          Ver {Math.min(left, STEP)} más
          <span className="sr-only"> de {left} que quedan</span>
        </button>
      )}
    </div>
  );
}

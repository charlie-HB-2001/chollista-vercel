"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { buttonClass } from "../button";

/** En pantallas estrechas los desplegables se guardan detrás de un botón, para que la lista empiece antes. */
export function FilterSelects({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={buttonClass({ variant: "outline", className: "md:hidden" })}>
        <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
        Filtros{active > 0 && ` (${active})`}
      </button>
      <div className={`${open ? "grid w-full grid-cols-2 gap-2" : "hidden"} md:contents`}>{children}</div>
    </>
  );
}

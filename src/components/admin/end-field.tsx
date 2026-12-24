"use client";

import { useRef } from "react";
import { endOfDay } from "@/lib/admin/end-date";
import { buttonClass } from "../button";
import { TextField } from "./form";

const shortcuts = [
  { label: "Hoy", days: 0 },
  { label: "Mañana", days: 1 },
  { label: "3 días", days: 3 },
  { label: "7 días", days: 7 },
];

/** Fecha de fin con atajos. `suggested` es la que se ha leído en el mensaje: se propone, no se rellena sola. */
export function EndField({ defaultValue, suggested }: { defaultValue: string; suggested?: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const set = (value: string) => {
    root.current!.querySelector("input")!.value = value;
  };
  return (
    <div ref={root}>
      <TextField name="valid_until" type="datetime-local" label="Termina" defaultValue={defaultValue} hint="Hora de Madrid. Vacío si no se sabe." />
      <div role="group" aria-label="Atajos para la fecha de fin" className="mt-2 flex flex-wrap gap-1.5">
        {suggested && (
          <button type="button" onClick={() => set(suggested)} className={buttonClass({ size: "sm", variant: "soft" })}>
            Según el mensaje: {suggested.slice(8, 10)}/{suggested.slice(5, 7)}, {suggested.slice(11)}
          </button>
        )}
        {shortcuts.map((s) => (
          <button key={s.days} type="button" onClick={() => set(endOfDay(Date.now(), s.days))} className={buttonClass({ size: "sm", variant: "outline" })}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

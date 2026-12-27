"use client";

import { useId } from "react";
import { parseNumber } from "@/lib/calculators";

const grouped = new Intl.NumberFormat("es-ES", { useGrouping: "always", maximumFractionDigits: 1 });
/** Con punto de millares también en los de cuatro cifras, como en las tablas: «1.500». */
export const formatNumber = (n: number) => grouped.format(n);

export const inputClass = "h-11 w-full rounded-control border bg-panel px-3 text-base text-ink placeholder:text-muted";
export const labelClass = "mb-1 block text-label font-medium";

/** Campo con número. Es de texto porque el de tipo «number» no admite la coma en todos los navegadores. */
export function NumberField({ label, unit, value, onValue, hint }: { label: string; unit?: string; value: string; onValue: (v: string) => void; hint?: string }) {
  const id = useId();
  const wrong = value.trim() !== "" && !parseNumber(value);
  const note = wrong ? "Escribe un número mayor que cero" : hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>
        {label}
        {unit && <span className="font-normal text-muted"> ({unit})</span>}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        // Los campos llegan rellenos con un ejemplo: así se cambia sin borrarlo antes.
        onFocus={(e) => e.target.select()}
        aria-invalid={wrong || undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`${inputClass} ${wrong ? "border-danger" : "border-line-field"}`}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-caption ${wrong ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

/** Elegir una opción entre pocas, con todas a la vista. Son botones de opción de verdad: se mueven con las flechas. */
export function Choice<T extends string>({ legend, hint, options, value, onValue, tiles = false }: { legend: string; /** Dónde mirarlo. */ hint?: string; options: readonly Option<T>[]; /** Sin valor, ninguna marcada. */ value: T | undefined; onValue: (v: T) => void; /** Con el icono encima del nombre. */ tiles?: boolean }) {
  const name = useId();
  return (
    <fieldset className="min-w-0" aria-describedby={hint ? `${name}-hint` : undefined}>
      <legend className="mb-1.5 text-label font-medium">{legend}</legend>
      {hint && (
        <p id={`${name}-hint`} className="-mt-1 mb-2 text-caption text-muted">
          {hint}
        </p>
      )}
      <div className={tiles ? "grid grid-cols-3 gap-2 sm:grid-cols-5" : "flex flex-wrap gap-2"}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-control border text-label transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
              o.value === value ? "border-accent bg-accent-soft font-semibold text-accent-strong" : "border-line bg-panel font-medium text-ink-soft hover:border-line-strong hover:text-ink"
            } ${tiles ? "flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 px-1.5 py-2 text-center leading-tight" : "inline-flex min-h-11 items-center gap-1.5 px-3.5 md:min-h-10"}`}
          >
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onValue(o.value)} className="sr-only" />
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Resultado destacado. Los lectores de pantalla lo leen al cambiar. */
export function Result({ children }: { children: React.ReactNode }) {
  return <output className="block rounded-card bg-accent-soft p-4 text-body text-ink md:p-5">{children}</output>;
}

/** Una cifra grande con su explicación. */
export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <span className="block min-w-0">
      <span className="tabular block text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-accent-strong md:text-title">{value}</span>
      <span className="block text-label text-ink-soft">{label}</span>
    </span>
  );
}

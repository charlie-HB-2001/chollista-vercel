"use client";

import { useState } from "react";
import { Plus, Trophy } from "lucide-react";
import { buttonClass } from "@/components/button";
import { comparePacks, type Pack } from "@/lib/calculators";
import { Choice, Figure, NumberField, Result } from "./fields";

const unitPrice = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 3 });
const percent = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

const measures = [
  { value: "lavados", label: "Lavados", field: "Lavados", per: "por lavado", factor: 1 },
  { value: "rollos", label: "Rollos", field: "Rollos", per: "por rollo", factor: 1 },
  { value: "gramos", label: "Peso", field: "Gramos", per: "por kilo", factor: 1000 },
  { value: "mililitros", label: "Volumen", field: "Mililitros", per: "por litro", factor: 1000 },
  { value: "unidades", label: "Unidades", field: "Unidades", per: "por unidad", factor: 1 },
] as const;
type Measure = (typeof measures)[number]["value"];

const names = ["A", "B", "C", "D"];
const empty = (name: string): Pack => ({ name, price: "", units: "" });

export function PacksTool() {
  const [measure, setMeasure] = useState<Measure>("lavados");
  // El mismo ejemplo que explica la página.
  const [packs, setPacks] = useState<Pack[]>([
    { name: "A", price: "20", units: "100" },
    { name: "B", price: "9", units: "30" },
  ]);
  const { field, per, factor } = measures.find((m) => m.value === measure)!;
  const change = (i: number, value: Partial<Pack>) => setPacks((all) => all.map((p, n) => (n === i ? { ...p, ...value } : p)));
  const results = comparePacks(packs, factor);
  const [best, second] = results;
  // Lo que se ve con dos decimales iguales no merece llamarse más barato.
  const tie = second && second.extra < 0.5;

  return (
    <div className="space-y-5">
      <Choice legend="¿Qué comparas?" value={measure} onValue={setMeasure} options={measures} />
      <div className="grid gap-3 sm:grid-cols-2">
        {packs.map((p, i) => {
          const wins = results.length > 1 && !tie && best.name === p.name;
          return (
            <fieldset key={p.name} className={`min-w-0 rounded-field border p-3.5 ${wins ? "border-accent bg-accent-softer" : "border-line"}`}>
              <legend className="sr-only">Envase {p.name}</legend>
              <p className="mb-2 flex items-center justify-between text-label font-semibold" aria-hidden>
                Envase {p.name}
                {wins && (
                  <span className="inline-flex items-center gap-1 text-caption text-accent-strong">
                    <Trophy size={14} strokeWidth={1.75} /> Sale mejor
                  </span>
                )}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Precio" unit="€" value={p.price} onValue={(price) => change(i, { price })} />
                <NumberField label={field} value={p.units} onValue={(units) => change(i, { units })} />
              </div>
            </fieldset>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {packs.length < names.length && (
          <button type="button" onClick={() => setPacks((all) => [...all, empty(names[all.length])])} className={buttonClass({ variant: "outline" })}>
            <Plus size={16} strokeWidth={1.75} aria-hidden />
            Añadir otro envase
          </button>
        )}
        <button type="button" onClick={() => setPacks([empty("A"), empty("B")])} className={buttonClass({ variant: "ghost" })}>
          Vaciar
        </button>
      </div>
      <Result>
        {results.length < 2 ? (
          "Rellena dos envases para compararlos."
        ) : (
          <>
            <Figure value={tie ? `${best.name} y ${second.name}, casi igual` : `Sale mejor el envase ${best.name}`} label={`${unitPrice.format(best.perUnit)} ${per}`} />
            <span className="mt-3 block space-y-0.5 text-label text-ink-soft">
              {results.slice(1).map((r) => (
                <span key={r.name} className="tabular block">
                  Envase {r.name}: {unitPrice.format(r.perUnit)} {per}
                  {r.extra >= 0.5 && `, un ${percent.format(r.extra)} % más`}
                </span>
              ))}
            </span>
          </>
        )}
      </Result>
    </div>
  );
}

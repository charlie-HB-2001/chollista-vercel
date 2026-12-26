"use client";

import { useId, useState } from "react";
import { comparePacks, consumption, parseNumber, type Pack } from "@/lib/calculators";
import { formatPrice } from "@/lib/format";

const unitPrice = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 3 });
const decimal = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

/** Campo con número. Es de texto porque el de tipo «number» no admite la coma en todos los navegadores. */
function NumberField({ label, unit, value, onValue, placeholder }: { label: string; unit?: string; value: string; onValue: (v: string) => void; placeholder?: string }) {
  const id = useId();
  const wrong = value.trim() !== "" && !parseNumber(value);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-label font-medium">
        {label}
        {unit && <span className="font-normal text-muted"> ({unit})</span>}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValue(e.target.value)}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `${id}-error` : undefined}
        className={`h-11 w-full rounded-control border bg-panel px-3 text-base text-ink placeholder:text-muted ${wrong ? "border-danger" : "border-line-field"}`}
      />
      {wrong && (
        <p id={`${id}-error`} className="mt-1 text-caption text-danger">
          Escribe un número mayor que cero
        </p>
      )}
    </div>
  );
}

const Result = ({ children }: { children: React.ReactNode }) => <output className="mt-4 block rounded-field bg-accent-soft p-4 text-body text-ink">{children}</output>;

const names = ["A", "B", "C"];

export function PackCalculator() {
  const [packs, setPacks] = useState<Pack[]>(names.map((name) => ({ name, price: "", units: "" })));
  const change = (i: number, value: Partial<Pack>) => setPacks((all) => all.map((p, n) => (n === i ? { ...p, ...value } : p)));
  const results = comparePacks(packs);
  const [best, second] = results;
  // Lo que se ve con dos decimales iguales no merece llamarse más barato.
  const tie = second && second.extra < 0.5;
  return (
    <>
      <div className="mt-4 space-y-4">
        {packs.map((p, i) => (
          <fieldset key={p.name}>
            <legend className="mb-1.5 text-label font-semibold">
              Envase {p.name}
              {i === 2 && <span className="font-normal text-muted"> (si quieres)</span>}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Precio" unit="€" value={p.price} onValue={(price) => change(i, { price })} />
              <NumberField label="Cantidad" value={p.units} onValue={(units) => change(i, { units })} />
            </div>
          </fieldset>
        ))}
      </div>
      <Result>
        {results.length < 2 ? (
          "Rellena dos envases para compararlos."
        ) : (
          <>
            <strong className="font-semibold">{tie ? `Los envases ${best.name} y ${second.name} salen casi igual.` : `Sale mejor el envase ${best.name}.`}</strong>
            <span className="mt-1.5 block space-y-0.5 text-label text-ink-soft">
              {results.map((r) => (
                <span key={r.name} className="tabular block">
                  Envase {r.name}: {unitPrice.format(r.perUnit)} por unidad
                  {r.extra >= 0.5 && `, un ${decimal.format(r.extra)} % más`}
                </span>
              ))}
            </span>
          </>
        )}
      </Result>
    </>
  );
}

export function PowerCalculator() {
  const [watts, setWatts] = useState("");
  const [hours, setHours] = useState("");
  const [price, setPrice] = useState("");
  const used = consumption(watts, hours);
  const perKwh = parseNumber(price);
  const tooLong = (parseNumber(hours) ?? 0) > 24;
  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <NumberField label="Potencia" unit="W" value={watts} onValue={setWatts} />
        <NumberField label="Horas al día" value={hours} onValue={setHours} />
        <NumberField label="Tu precio" unit="€ por kWh" value={price} onValue={setPrice} />
      </div>
      <Result>
        {tooLong ? (
          "Un día tiene 24 horas: revisa ese dato."
        ) : !used ? (
          "Escribe la potencia y las horas para ver el consumo."
        ) : (
          <>
            <strong className="tabular block font-semibold">
              {decimal.format(used.month)} kWh al mes{perKwh ? `: ${formatPrice(used.month * perKwh)}` : ""}
            </strong>
            <span className="tabular mt-0.5 block text-label text-ink-soft">
              {decimal.format(used.year)} kWh al año{perKwh ? `: ${formatPrice(used.year * perKwh)}` : ""}
            </span>
            {!perKwh && <span className="mt-1.5 block text-label text-ink-soft">Añade el precio del kWh de tu factura para verlo en euros.</span>}
          </>
        )}
      </Result>
    </>
  );
}

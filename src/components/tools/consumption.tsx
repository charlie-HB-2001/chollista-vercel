"use client";

import { useState } from "react";
import { AirVent, CookingPot, Heater, Microwave, Plug, Refrigerator, SquareStack, Tv, WashingMachine, Wind, type LucideIcon } from "lucide-react";
import { parseNumber, usage, type Usage } from "@/lib/calculators";
import { formatPrice } from "@/lib/format";
import { Choice, Figure, formatNumber, NumberField, Result } from "./fields";

interface Appliance {
  id: string;
  name: string;
  Icon: LucideIcon;
  usage: Usage;
}

/** Ejemplos de partida. Las potencias están en la tabla de la página, con sus fuentes; las horas son inventadas. */
export const appliances: Appliance[] = [
  { id: "calefactor", name: "Calefactor", Icon: Heater, usage: { kind: "power", watts: "1.500", hours: "4" } },
  { id: "aire", name: "Aire", Icon: AirVent, usage: { kind: "power", watts: "1.000", hours: "5" } },
  { id: "horno", name: "Horno", Icon: CookingPot, usage: { kind: "power", watts: "2.000", hours: "0,5" } },
  { id: "freidora", name: "Freidora de aire", Icon: Wind, usage: { kind: "power", watts: "1.700", hours: "0,5" } },
  { id: "vitro", name: "Vitro", Icon: SquareStack, usage: { kind: "power", watts: "1.800", hours: "1" } },
  { id: "microondas", name: "Microondas", Icon: Microwave, usage: { kind: "power", watts: "1.200", hours: "0,25" } },
  { id: "television", name: "Televisor", Icon: Tv, usage: { kind: "power", watts: "100", hours: "4" } },
  { id: "lavadora", name: "Lavadora", Icon: WashingMachine, usage: { kind: "cycles", per100: "90", perWeek: "4" } },
  { id: "nevera", name: "Nevera", Icon: Refrigerator, usage: { kind: "year", perYear: "662" } },
  { id: "otro", name: "Otro", Icon: Plug, usage: { kind: "power", watts: "", hours: "" } },
];

const cost = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 3 });

/** Lo que cuesta cada hora o cada lavado. */
function perUse(u: Usage, price: number): string | null {
  if (u.kind === "power") return `Cada hora encendido: ${cost.format((parseNumber(u.watts)! / 1000) * price)}`;
  if (u.kind === "cycles") return `Cada lavado: ${cost.format((parseNumber(u.per100)! / 100) * price)}`;
  return null;
}

export function ConsumptionTool() {
  const [id, setId] = useState(appliances[0].id);
  // Lo que se cambia en un aparato se conserva al mirar otro.
  const [usages, setUsages] = useState<Record<string, Usage>>(() => Object.fromEntries(appliances.map((a) => [a.id, a.usage])));
  const [price, setPrice] = useState("0,15");
  const current = usages[id];
  const change = (u: Usage) => setUsages((all) => ({ ...all, [id]: u }));
  const used = usage(current);
  const perKwh = parseNumber(price);
  const tooLong = current.kind === "power" && (parseNumber(current.hours) ?? 0) > 24;

  const compared = appliances
    .flatMap((a) => {
      const u = usage(usages[a.id]);
      return u ? [{ ...a, month: u.month }] : [];
    })
    .sort((a, b) => b.month - a.month);
  const top = compared[0]?.month ?? 1;

  return (
    <div className="space-y-5">
      <Choice legend="¿Qué aparato es?" tiles value={id} onValue={setId} options={appliances.map(({ id: value, name, Icon }) => ({ value, label: name, icon: <Icon size={20} strokeWidth={1.75} aria-hidden /> }))} />
      <div className="grid gap-3 sm:grid-cols-3">
        {current.kind === "power" && (
          <>
            <NumberField label="Potencia" unit="W" value={current.watts} onValue={(watts) => change({ ...current, watts })} hint="En la etiqueta del aparato" />
            <NumberField label="Horas al día" value={current.hours} onValue={(hours) => change({ ...current, hours })} hint="Media hora es 0,5" />
          </>
        )}
        {current.kind === "cycles" && (
          <>
            <NumberField label="Consumo" unit="kWh / 100 ciclos" value={current.per100} onValue={(per100) => change({ ...current, per100 })} hint="En la etiqueta energética" />
            <NumberField label="Lavados a la semana" value={current.perWeek} onValue={(perWeek) => change({ ...current, perWeek })} />
          </>
        )}
        {current.kind === "year" && <NumberField label="Consumo" unit="kWh al año" value={current.perYear} onValue={(perYear) => change({ ...current, perYear })} hint="En la etiqueta energética" />}
        <NumberField label="Precio de la luz" unit="€ por kWh" value={price} onValue={setPrice} hint="Ejemplo: pon el de tu factura" />
      </div>
      <Result>
        {tooLong ? (
          "Un día tiene 24 horas: revisa ese dato."
        ) : !used ? (
          "Rellena los datos del aparato para ver el consumo."
        ) : (
          <>
            <span className="grid grid-cols-2 gap-4">
              <Figure value={perKwh ? formatPrice(used.month * perKwh) : `${formatNumber(used.month)} kWh`} label={perKwh ? `al mes · ${formatNumber(used.month)} kWh` : "al mes"} />
              <Figure value={perKwh ? formatPrice(used.year * perKwh) : `${formatNumber(used.year)} kWh`} label={perKwh ? `en un año igual · ${formatNumber(used.year)} kWh` : "en un año igual"} />
            </span>
            <span className="tabular mt-3 block text-label text-ink-soft">{perKwh ? perUse(current, perKwh) : "Añade el precio del kWh para verlo en euros."}</span>
          </>
        )}
      </Result>
      {compared.length > 1 && (
        <section aria-labelledby="comparar-aparatos">
          <h2 id="comparar-aparatos" className="text-body font-semibold">Frente a otros aparatos, al mes</h2>
          <p className="mt-0.5 text-label text-muted">Con los números de ejemplo de cada uno y los que tú hayas cambiado.</p>
          <ul className="mt-3 space-y-2">
            {compared.map(({ id: key, name, month }) => (
              <li key={key} className={`grid grid-cols-[7rem_minmax(0,1fr)_4.75rem] items-center gap-2.5 text-label ${key === id ? "font-semibold text-ink" : "text-ink-soft"}`}>
                <span className="truncate">{name}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-subtle" aria-hidden>
                  <span className={`block h-full rounded-full ${key === id ? "bg-accent" : "bg-line-strong"}`} style={{ width: `${Math.max(1.5, (month / top) * 100)}%` }} />
                </span>
                <span className="tabular text-right">{perKwh ? formatPrice(month * perKwh) : `${formatNumber(month)} kWh`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

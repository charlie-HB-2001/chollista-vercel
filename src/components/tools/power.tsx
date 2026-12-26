"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Snowflake } from "lucide-react";
import { coolingPower, heatingPower, type Insulation, type Sun } from "@/lib/calculators";
import { Choice, Figure, formatNumber, NumberField, Result } from "./fields";

/** Los vatios de los calefactores y radiadores portátiles más comunes. */
const COMMON = [1000, 1500, 2000, 2500];

export function PowerTool() {
  const [mode, setMode] = useState<"calor" | "frio">("calor");
  const [area, setArea] = useState("15");
  const [height, setHeight] = useState("2,5");
  const [insulation, setInsulation] = useState<Insulation>("medio");
  const [sun, setSun] = useState<Sun>("normal");
  const [people, setPeople] = useState("2");
  const [kitchen, setKitchen] = useState<"no" | "si">("no");
  const heat = heatingPower(area, height, insulation);
  const cold = coolingPower(area, height, sun, Number(people), kitchen === "si");
  const enough = heat && COMMON.find((w) => w >= heat[0]);

  return (
    <div className="space-y-5">
      <Choice
        legend="¿Para qué es?"
        value={mode}
        onValue={setMode}
        options={[
          { value: "calor", label: "Calentar", icon: <Flame size={17} strokeWidth={1.75} aria-hidden /> },
          { value: "frio", label: "Enfriar", icon: <Snowflake size={17} strokeWidth={1.75} aria-hidden /> },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Superficie" unit="m²" value={area} onValue={setArea} hint="Largo por ancho" />
        <NumberField label="Altura del techo" unit="m" value={height} onValue={setHeight} hint="Lo normal es 2,5" />
      </div>
      {mode === "calor" ? (
        <Choice
          legend="Aislamiento"
          value={insulation}
          onValue={setInsulation}
          options={[
            { value: "bueno", label: "Bueno: doble cristal" },
            { value: "medio", label: "Medio" },
            { value: "malo", label: "Malo: ventanas viejas" },
          ]}
        />
      ) : (
        <>
          <Choice
            legend="Sol que recibe"
            value={sun}
            onValue={setSun}
            options={[
              { value: "sombra", label: "Mucha sombra" },
              { value: "normal", label: "Normal" },
              { value: "este-oeste", label: "Mucho, este u oeste" },
              { value: "sur", label: "Mucho, sur" },
            ]}
          />
          <div className="flex flex-wrap gap-x-8 gap-y-5">
            <Choice legend="Personas a la vez" value={people} onValue={setPeople} options={["2", "3", "4", "5"].map((value) => ({ value, label: value === "2" ? "1 o 2" : value }))} />
            <Choice
              legend="¿Es una cocina?"
              value={kitchen}
              onValue={setKitchen}
              options={[
                { value: "no", label: "No" },
                { value: "si", label: "Sí" },
              ]}
            />
          </div>
        </>
      )}
      <Result>
        {mode === "calor" ? (
          heat ? (
            <>
              <Figure value={heat[0] === heat[1] ? `${formatNumber(heat[0])} W` : `${formatNumber(heat[0])} a ${formatNumber(heat[1])} W`} label="de calefacción para esa habitación" />
              <span className="mt-3 block text-label text-ink-soft">
                {enough ? `Busca un aparato de ${formatNumber(enough)} W o algo más.` : "Es demasiado para un solo calefactor: reparte la potencia entre varios o usa la calefacción de casa."}
              </span>
            </>
          ) : (
            "Escribe los metros y la altura de la habitación."
          )
        ) : cold ? (
          <>
            <span className="grid grid-cols-2 gap-4">
              <Figure value={formatNumber(cold.frigorias)} label="frigorías por hora" />
              <Figure value={`${formatNumber(cold.watts / 1000)} kW`} label="de potencia de frío" />
            </span>
            <span className="tabular mt-3 block text-label text-ink-soft">En la caja también puede poner {formatNumber(cold.btu)} BTU/h.</span>
          </>
        ) : (
          "Escribe los metros y la altura de la habitación."
        )}
      </Result>
      <p className="text-label text-ink-soft">
        ¿Y cuánto gastará? Míralo en la{" "}
        <Link href="/herramientas/consumo-electrico" className="font-medium text-accent-strong underline">
          calculadora de consumo eléctrico
        </Link>
        .
      </p>
    </div>
  );
}

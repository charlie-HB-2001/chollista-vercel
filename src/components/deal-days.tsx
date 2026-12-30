"use client";

import { dealDays } from "@/lib/ending";
import { useNow } from "./use-now";

/**
 * Lo que encabeza un chollo sin precio que enseñar: los días que le quedan o, sin fecha de fin, los que lleva publicado.
 * Va al tamaño de un título, no al del número principal (decisión del propietario).
 */
export function DealDays({ publishedAt, validUntil }: { publishedAt: string; validUntil: string | null }) {
  const now = useNow();
  // En el HTML del servidor no se sabe el día: se guarda el sitio para que nada se mueva.
  const { value, note } = now === null ? { value: "0 días", note: "" } : dealDays({ publishedAt, validUntil }, now);
  const [, count, unit] = value.match(/^(\d+)( .*)$/) ?? [null, value, ""];
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${now === null ? "invisible" : ""}`}>
      <span className="tabular text-heading font-semibold">
        {count}
        {unit && <span className="whitespace-pre text-body font-medium text-muted">{unit}</span>}
      </span>
      <span className="text-caption text-muted">{note}</span>
    </p>
  );
}

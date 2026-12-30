"use client";

import { dealDays } from "@/lib/ending";
import { MainNumber } from "./main-number";
import { useNow } from "./use-now";

/** Número principal de un chollo sin precio que enseñar: los días que le quedan o, sin fecha de fin, los que lleva publicado. */
export function DealDays({ publishedAt, validUntil }: { publishedAt: string; validUntil: string | null }) {
  const now = useNow();
  // En el HTML del servidor no se sabe el día: se guarda el sitio para que nada se mueva.
  const { value, note } = now === null ? { value: "0 días", note: "" } : dealDays({ publishedAt, validUntil }, now);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${now === null ? "invisible" : ""}`}>
      <MainNumber value={value} />
      <span className="text-caption text-muted">{note}</span>
    </p>
  );
}

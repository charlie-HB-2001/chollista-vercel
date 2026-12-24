"use client";

import { Clock } from "lucide-react";
import { dealEnding, type Ending } from "@/lib/ending";
import { useNow } from "./use-now";

const tone: Record<Ending["state"], string> = { later: "text-muted", soon: "font-semibold text-warning", ended: "font-semibold text-danger" };

/** Cuándo termina el chollo. Se actualiza solo mientras la página está abierta. */
export function DealEnding({ validUntil }: { validUntil: string }) {
  const { text, state } = dealEnding(validUntil, useNow());
  return (
    <time dateTime={validUntil} className={`tabular inline-flex items-center gap-1.5 whitespace-nowrap text-caption ${tone[state]}`}>
      <Clock size={14} strokeWidth={1.75} aria-hidden />
      {text}
    </time>
  );
}

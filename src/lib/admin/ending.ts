/** Filtro de los chollos publicados por su fecha de fin. */
export type EndingFilter = "sin-fecha" | "pronto" | "pasada";

export const endingOptions: { value: EndingFilter; label: string }[] = [
  { value: "sin-fecha", label: "Publicados sin fecha de fin" },
  { value: "pronto", label: "Terminan en 24 horas" },
  { value: "pasada", label: "Publicados con la fecha pasada" },
];

export function endingFilter(validUntil: string | null, now: number): EndingFilter | null {
  if (!validUntil) return "sin-fecha";
  const left = Date.parse(validUntil) - now;
  if (left <= 0) return "pasada";
  return left <= 24 * 60 * 60 * 1000 ? "pronto" : null;
}

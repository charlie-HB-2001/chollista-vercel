import { describe, expect, it } from "vitest";
import { endFromText, endOfDay } from "@/lib/admin/end-date";

const sent = "2026-12-24T19:00:00Z";
const read = (text: string, at = sent) => endFromText(text, at);

describe("fechas de fin propuestas", () => {
  it("calcula el final del día en Madrid, también al cambiar la hora", () => {
    expect(endOfDay(Date.parse("2026-12-24T23:30:00Z"), 0)).toBe("2026-12-25T23:59");
    expect(endOfDay(Date.parse("2027-03-27T22:30:00Z"), 1)).toBe("2027-03-28T23:59");
    expect(endOfDay(Date.parse("2026-12-30T10:00:00Z"), 3)).toBe("2027-01-02T23:59");
  });

  it("lee la fecha que dice el mensaje", () => {
    expect(read("Oferta hasta el 26/12")).toBe("2026-12-26T23:59");
    expect(read("Hasta el viernes 26-12-2026 a las 22:00")).toBe("2026-12-26T22:00");
    expect(read("🔥 Termina el 3 de enero a las 9")).toBe("2027-01-03T09:00");
    expect(read("Válido hasta el día 31 dic")).toBe("2026-12-31T23:59");
    expect(read("¡SOLO HOY!")).toBe("2026-12-24T23:59");
    expect(read("Hasta mañana a las 12:00")).toBe("2026-12-25T12:00");
  });

  it("no propone nada si no está claro, no existe o ya ha pasado", () => {
    for (const text of ["Hasta un 26% de descuento", "Hasta 20 € menos", "Hasta el 31/02", "Hasta el 20/12", "Llega el 26/12", "Hasta el 26/13", "Solo hoy a las 25:00", "Hasta mañana por la noche", ""]) expect(read(text), text).toBeNull();
    // Un mensaje viejo del mismo año no salta al siguiente.
    expect(read("Hasta el 3/5", "2026-07-01T10:00:00Z")).toBeNull();
  });
});

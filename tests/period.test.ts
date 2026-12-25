import { describe, expect, it } from "vitest";
import { inPeriod, periodRange } from "@/lib/admin/period";

describe("días en hora de Madrid", () => {
  // Las 0:30 del día 26 en Madrid: en UTC todavía es 25.
  const now = Date.parse("2026-12-25T23:30:00Z");

  it("cuenta el día de Madrid, no el de UTC", () => {
    expect(periodRange("hoy", now)).toEqual({ from: "2026-12-25T23:00:00.000Z", to: "2026-12-26T23:00:00.000Z" });
    expect(periodRange("ayer", now)).toEqual({ from: "2026-12-24T23:00:00.000Z", to: "2026-12-25T23:00:00.000Z" });
    expect(periodRange("semana", now)).toEqual({ from: "2026-12-19T23:00:00.000Z", to: "2026-12-26T23:00:00.000Z" });
  });

  it("el día en que cambia la hora dura 23 horas", () => {
    expect(periodRange("hoy", Date.parse("2027-03-28T10:00:00Z"))).toEqual({ from: "2027-03-27T23:00:00.000Z", to: "2027-03-28T22:00:00.000Z" });
  });

  it("entiende las fechas tal como las da la base de datos", () => {
    expect(inPeriod("2026-12-25T23:00:00.123456+00:00", "hoy", now)).toBe(true);
    expect(inPeriod("2026-12-25T22:59:59.9+00:00", "hoy", now)).toBe(false);
    expect(inPeriod("2026-12-25T22:59:59.9+00:00", "ayer", now)).toBe(true);
  });
});

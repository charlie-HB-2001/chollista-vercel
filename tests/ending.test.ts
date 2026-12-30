import { describe, expect, it } from "vitest";
import { dealDays, dealEnding } from "@/lib/ending";

const at = (iso: string) => Date.parse(iso);
const text = (end: string, now: string) => dealEnding(end, at(now)).text;

describe("días de un chollo", () => {
  const deal = (publishedAt: string, validUntil: string | null = null) => ({ publishedAt, validUntil });
  it("sin fecha de fin cuenta los días desde que se publicó, en Madrid", () => {
    expect(dealDays(deal("2026-12-14T10:00:00Z"), at("2026-12-30T08:00:00Z"))).toEqual({ value: "16 días", note: "desde que se publicó" });
    // Las 23:30 UTC ya son del día siguiente en Madrid.
    expect(dealDays(deal("2026-12-14T10:00:00Z"), at("2026-12-14T23:30:00Z")).value).toBe("1 día");
    expect(dealDays(deal("2026-12-14T10:00:00Z"), at("2026-12-14T12:00:00Z")).value).toBe("Publicado hoy");
  });
  it("con fecha de fin cuenta los que quedan", () => {
    const d = deal("2026-12-14T10:00:00Z", "2027-01-02T22:59:00Z");
    expect(dealDays(d, at("2026-12-30T08:00:00Z"))).toEqual({ value: "3 días", note: "para que termine" });
    expect(dealDays(d, at("2027-01-02T08:00:00Z")).value).toBe("Termina hoy");
    expect(dealDays(d, at("2027-01-03T08:00:00Z")).value).toBe("Oferta terminada");
  });
});

describe("fecha de fin de un chollo", () => {
  it("avisa cuando termina hoy o mañana, en hora de Madrid", () => {
    expect(dealEnding("2026-12-26T22:59:00Z", at("2026-12-26T08:00:00Z"))).toEqual({ text: "Termina hoy a las 23:59", state: "soon" });
    // Las 23:30 UTC ya son del día siguiente en Madrid.
    expect(text("2026-12-26T23:30:00Z", "2026-12-26T08:00:00Z")).toBe("Termina mañana a las 00:30");
    expect(text("2026-12-26T23:30:00Z", "2026-12-26T23:10:00Z")).toBe("Termina hoy a las 00:30");
  });

  it("acierta con «mañana» cuando cambia la hora y a fin de año", () => {
    expect(text("2027-03-28T20:00:00Z", "2027-03-27T22:30:00Z")).toBe("Termina mañana a las 22:00");
    expect(text("2026-10-26T07:00:00Z", "2026-10-24T22:30:00Z")).toBe("Termina mañana a las 08:00");
    expect(text("2027-01-01T11:00:00Z", "2026-12-31T11:00:00Z")).toBe("Termina mañana a las 12:00");
  });

  it("da la fecha si queda más, o si todavía no se sabe la hora", () => {
    expect(text("2026-12-30T22:59:00Z", "2026-12-26T08:00:00Z")).toBe("Hasta el 30 dic 2026");
    expect(dealEnding("2026-12-26T22:59:00Z", null)).toEqual({ text: "Hasta el 26 dic 2026", state: "later" });
  });

  it("dice que ha terminado desde el momento exacto", () => {
    expect(dealEnding("2026-12-26T10:00:00Z", at("2026-12-26T10:00:00Z")).state).toBe("ended");
  });
});

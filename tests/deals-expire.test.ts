import { expect, it } from "vitest";
import { dealsExpire } from "@/lib/repository";

const NOW = Date.parse("2026-12-27T12:00:00Z");
const DAY = 24 * 3600;

it("guarda la página un día si ningún chollo termina antes", () => {
  expect(dealsExpire([], NOW)).toBe(DAY);
  expect(dealsExpire([null, "2027-01-10T12:00:00Z"], NOW)).toBe(DAY);
});

it("la guarda hasta que termina el primero, y nunca menos de una hora", () => {
  expect(dealsExpire([null, "2026-12-27T20:00:00Z", "2026-12-27T15:00:00Z"], NOW)).toBe(3 * 3600);
  expect(dealsExpire(["2026-12-27T12:10:00Z"], NOW)).toBe(3600);
});

it("no cuenta los que ya han terminado", () => {
  expect(dealsExpire(["2026-12-27T11:00:00Z"], NOW)).toBe(DAY);
});

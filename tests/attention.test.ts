import { describe, expect, it } from "vitest";
import { attention, type Counts } from "@/lib/admin/attention";

const nothing: Counts = { queue: 0, dealsToReview: 0, dealsOverdue: 0, dealsEnding: 0, dealsOpenEnded: 0, recentErrors: 0, unlinked: 0, incomplete: 0, channelsWaiting: 0, silentChannels: [] };

describe("pendientes del resumen", () => {
  it("sin nada pendiente no señala nada", () => {
    expect(attention(nothing)).toEqual({ today: [], later: [] });
  });

  it("separa lo que no puede esperar y lleva a la lista ya filtrada", () => {
    const { today, later } = attention({ ...nothing, queue: 1, dealsEnding: 2, incomplete: 5, silentChannels: ["Ofertas"] });
    expect(today.map((t) => [t.title, t.href])).toEqual([
      ["2 chollos terminan en 24 horas", "/admin/chollos?fin=pronto"],
    ]);
    expect(later.map((t) => t.title)).toEqual(["1 mensaje por revisar", "5 fichas incompletas", "«Ofertas» lleva más de 3 días sin mensajes"]);
  });
});

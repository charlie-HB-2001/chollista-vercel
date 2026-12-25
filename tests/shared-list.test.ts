import { describe, expect, it } from "vitest";
import { MAX_SHARED, parseSharedList, sharedListPath } from "@/lib/shared-list";

describe("lista compartida", () => {
  it("lee lo mismo que escribe, en el mismo orden", () => {
    const slugs = ["tapo-c200", "anker-zolo-20000"];
    const url = new URL(sharedListPath(slugs), "https://ejemplo.es");
    expect(parseSharedList(url.hash)).toEqual(slugs);
    // Lo que va tras la almohadilla no llega al servidor.
    expect(url.pathname + url.search).toBe("/lista");
  });

  it("no comparte más productos de los que caben en un mensaje", () => {
    const many = Array.from({ length: 50 }, (_, i) => `producto-${i}`);
    expect(parseSharedList(sharedListPath(many).split("#")[1])).toEqual(many.slice(0, MAX_SHARED));
  });

  it("ignora lo repetido, lo cortado y lo que no es una ficha", () => {
    expect(parseSharedList("")).toEqual([]);
    expect(parseSharedList("#tapo-c200.tapo-c200..<script>.anker-")).toEqual(["tapo-c200"]);
  });
});

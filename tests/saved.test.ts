import { describe, expect, it } from "vitest";
import { merged, parseSaved, toggled } from "@/lib/saved";

describe("lista de guardados", () => {
  it("guarda al principio y quita al repetir", () => {
    expect(toggled(["a"], "b")).toEqual(["b", "a"]);
    expect(toggled(["b", "a"], "b")).toEqual(["a"]);
  });

  it("no crece sin límite", () => {
    const many = Array.from({ length: 200 }, (_, i) => String(i));
    expect(toggled(many, "nuevo")).toHaveLength(200);
    expect(toggled(many, "nuevo")[0]).toBe("nuevo");
  });

  it("añade una lista entera sin repetir ni perder lo que había", () => {
    expect(merged(["a", "b"], ["c", "b"])).toEqual(["c", "b", "a"]);
  });

  it("ignora datos estropeados", () => {
    for (const raw of [null, "", "{", "3", '{"a":1}']) expect(parseSaved(raw)).toEqual([]);
    expect(parseSaved('["a",1,"a",null,"b"]')).toEqual(["a", "b"]);
  });
});

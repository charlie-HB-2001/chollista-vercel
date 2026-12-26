import { describe, expect, it } from "vitest";
import { draw, parseDraw, parseNames, parseSlip, repeatedName, slipPath, type Couple } from "@/lib/secret-santa";

const hash = (path: string) => path.slice(path.indexOf("#"));

describe("amigo invisible", () => {
  it("lee los nombres como se pegan de un chat", () => {
    expect(parseNames("1. Ana\n- Luis  Pérez\n\n • Marta, Pablo;Eva\n")).toEqual(["Ana", "Luis Pérez", "Marta", "Pablo", "Eva"]);
    expect(repeatedName(["Ana", "Luis", "ana"])).toBe("ana");
    expect(repeatedName(["Ana", "Luis"])).toBeNull();
  });

  it("todos dan y reciben una vez, nunca a sí mismos ni a su pareja", () => {
    const names = ["Ana", "Luis", "Marta", "Pablo", "Eva"];
    const couples: Couple[] = [["Ana", "Luis"], ["Marta", "Pablo"]];
    for (let i = 0; i < 300; i++) {
      const pairs = draw(names, couples)!;
      expect(pairs.map(([g]) => g)).toEqual(names);
      expect(pairs.map(([, r]) => r).sort()).toEqual([...names].sort());
      for (const [g, r] of pairs) {
        expect(g).not.toBe(r);
        expect(couples.some((c) => c.includes(g) && c.includes(r))).toBe(false);
      }
    }
  });

  it("no favorece ningún reparto: con tres personas hay dos, a partes iguales", () => {
    let first = 0;
    for (let i = 0; i < 4000; i++) if (draw(["A", "B", "C"])![0][1] === "B") first++;
    expect(first).toBeGreaterThan(1750);
    expect(first).toBeLessThan(2250);
  });

  it("encuentra el reparto aunque casi no haya, y avisa si no existe", () => {
    // Dos grupos en los que nadie regala a los suyos: solo valen los cruces entre uno y otro.
    const a = Array.from({ length: 12 }, (_, i) => `a${i}`);
    const b = Array.from({ length: 12 }, (_, i) => `b${i}`);
    const within = (g: string[]): Couple[] => g.flatMap((x, i) => g.slice(i + 1).map((y): Couple => [x, y]));
    const pairs = draw([...a, ...b], [...within(a), ...within(b)])!;
    expect(new Set(pairs.map(([, r]) => r)).size).toBe(24);
    expect(pairs.every(([g, r]) => g[0] !== r[0])).toBe(true);
    expect(draw(["Ana", "Luis", "Marta"], [["Ana", "Luis"], ["Ana", "Marta"]])).toBeNull();
  });

  it("el enlace lleva todo, también tildes y emojis, y no enseña los nombres", () => {
    const slip = { giver: "Íñigo 🎁", receiver: "Begoña", budget: "Hasta 20 €", date: "2027-12-22" };
    const path = slipPath(slip);
    expect(path).toMatch(/^\/herramientas\/amigo-invisible\/papelito#[\w-]+$/);
    expect(parseSlip(hash(path))).toEqual(slip);
  });

  it("un enlace cortado o inventado no abre nada", () => {
    const path = hash(slipPath({ giver: "Ana", receiver: "Luis", budget: "", date: "" }));
    const encode = (v: unknown) => `#${btoa(JSON.stringify(v))}`;
    for (const bad of ["", "#", "#%%%", path.slice(0, -4), encode({}), encode(["Ana", "", "", ""]), encode(["Ana", 3, "", ""]), encode(["Ana", "x".repeat(61), "", ""])]) expect(parseSlip(bad), bad).toBeNull();
    expect(parseSlip(encode(["Ana", "Luis", "", "2027-99-99"]))?.date).toBe("");
  });

  it("un sorteo guardado que está estropeado se descarta", () => {
    const slips = [{ giver: "Ana", receiver: "Luis", budget: "", date: "" }];
    expect(parseDraw(JSON.stringify({ slips, sent: ["Ana", 4] }))).toEqual({ slips, sent: ["Ana"] });
    for (const bad of [null, "", "{", "null", "[]", '{"slips":[]}', '{"slips":[{"giver":"Ana"}]}']) expect(parseDraw(bad)).toBeNull();
  });
});

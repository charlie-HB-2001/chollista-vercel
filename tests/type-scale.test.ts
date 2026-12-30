import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("los tamaños de texto siguen una escala armónica: 1,2 en móvil y 1,25 en ordenador", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const [mobile, desktop] = [...css.matchAll(/:root \{([^}]*)\}/g)].map(([, body]) => Object.fromEntries([...body.matchAll(/--paso-([\w-]+): ([\d.]+)rem/g)].map(([, step, size]) => [step, Number(size)])));
  for (const [steps, ratio, last] of [[mobile, 1.2, 4], [desktop, 1.25, 5]] as const) {
    expect(steps["menos-1"]).toBeCloseTo(1 / ratio, 2);
    expect(steps["menos-medio"]).toBeCloseTo(1 / Math.sqrt(ratio), 2);
    for (let n = 1; n <= last; n++) expect(steps[n], `paso ${n}`).toBeCloseTo(ratio ** n, 2);
  }
});

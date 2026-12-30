import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const files = globSync(["src/components/**/*.{ts,tsx}", "src/app/(web)/**/*.tsx"]).filter((f) => !f.includes("components/admin"));
// La unidad de Tailwind son 4 px: los pasos pares son múltiplos de 8 y el 1, el único detalle de 4.
const spacing = /(?<![\w.\-/#])(?:[a-z-]+:)*-?(?:p|m|gap|space)[trblxy]?(?:-[xy])?-(\d+(?:\.\d+)?)(?![\w.\-/%])/g;
const height = /(?<![\w.\-/#])(?:[a-z-]+:)*(?:min-h|h)-(\d+(?:\.\d+)?)(?![\w.\-/%])/g;

it("los espacios de la web siguen la cuadrícula de 8 puntos", () => {
  expect(files.length).toBeGreaterThan(50);
  const wrong = files.flatMap((f) => {
    // El tamaño «sm» de los botones es del panel de administración.
    const code = readFileSync(f, "utf8").replace(/^ {2}sm: .*$/m, "");
    const bad = [...code.matchAll(spacing)].filter(([, n]) => Number(n) !== 1 && Number(n) % 2 !== 0);
    // Por debajo de 24 px son iconos y barras.
    const badHeight = [...code.matchAll(height)].filter(([, n]) => Number(n) >= 6 && Number(n) % 2 !== 0);
    return [...bad, ...badHeight].map(([c]) => `${f}: ${c}`);
  });
  expect(wrong).toEqual([]);
});

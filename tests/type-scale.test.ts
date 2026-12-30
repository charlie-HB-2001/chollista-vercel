import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const files = globSync(["src/components/**/*.{ts,tsx}", "src/app/(web)/**/*.tsx", "src/app/*.tsx"]).filter((f) => !f.includes("components/admin"));
const css = readFileSync("src/app/globals.css", "utf8");
const found = (pattern: RegExp) =>
  files.flatMap((f) => {
    // El tamaño «sm» de los botones es del panel de administración.
    const code = readFileSync(f, "utf8").replace(/^ {2}sm: .*$/m, "");
    return [...code.matchAll(pattern)].map(([c]) => `${f}: ${c}`);
  });

it("la web usa solo cuatro tamaños de letra: 48 (40 en móvil), 24, 17 y 13", () => {
  const px = Object.fromEntries([...css.matchAll(/^ {2}--text-(\w+): ([\d.]+)rem;/gm)].reverse().map(([, name, rem]) => [name, Number(rem) * 16]));
  expect(px).toMatchObject({ heading: 24, body: 17, caption: 13 });
  expect([...css.matchAll(/--tamano-principal: ([\d.]+)rem;/g)].map(([, rem]) => Number(rem) * 16)).toEqual([40, 48]);
  expect(css).toContain("--text-*: initial;");
  expect(found(/\btext-(?:label|base|title|xs|sm|lg|xl|\dxl|\[\d[^\]]*\])(?![\w-])/g)).toEqual([]);
});

it("la web usa solo tres grosores", () => {
  expect(found(/\bfont-(?:thin|extralight|light|bold|extrabold|black|\[[^\]]*\])(?![\w-])/g)).toEqual([]);
});

import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { MainNumber } from "@/components/main-number";

const html = (value: string) => renderToStaticMarkup(<MainNumber value={value} />);
const text = (value: string) => html(value).replace(/<[^>]+>/g, "");

it("solo la cifra entera va a tamaño grande y el texto se lee completo", () => {
  for (const [value, whole] of [["27,00 €", "27"], ["1.299,99 €", "1.299"], ["16 días", "16"], ["89 de 100", "89"]]) {
    expect(html(value)).toMatch(new RegExp(`text-display[^>]*>${whole.replace(".", "\\.")}<`));
    expect(text(value)).toBe(value);
  }
});

it("sin una cifra única queda como un título", () => {
  for (const value of ["Termina hoy", "1.500 a 2.000 W"]) {
    expect(html(value)).not.toContain("text-display");
    expect(text(value)).toBe(value);
  }
});

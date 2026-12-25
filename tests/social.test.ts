import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openGraph } from "@/lib/site";
import { tones } from "@/lib/social-image";

describe("compartir", () => {
  it("la imagen usa los mismos tonos que la web", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const token = (name: string) => new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
    const names = { "cuidado-personal": "cuidado", "ninos-familia": "familia", acento: "accent" } as Record<string, string>;
    for (const [id, tone] of Object.entries(tones)) {
      const name = names[id] ?? id;
      expect(tone.soft, id).toBe(token(`${name}-soft`));
      expect(tone.text, id).toBe(token(id === "acento" ? "accent-strong" : name));
    }
  });

  it("cada página lleva la imagen general, salvo las que tienen la suya", () => {
    expect(openGraph({ title: "Chollos", path: "/chollos" })).toMatchObject({ title: "Chollos · Chollista", siteName: "Chollista", images: [{ url: "/opengraph-image.png" }] });
    expect(openGraph({ title: "Guía", path: "/guias/g", image: { url: "/guias/g/imagen.png", alt: "Guía" } }).images).toEqual([{ url: "/guias/g/imagen.png", alt: "Guía", width: 1200, height: 630 }]);
    expect(openGraph({ title: "X", path: "/producto/x", ownImage: true })).not.toHaveProperty("images");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openGraph } from "@/lib/site";
import { colors } from "@/lib/social-image";

describe("compartir", () => {
  it("la imagen usa los mismos grises que la web", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const [name, value] of Object.entries(colors)) expect(css, name).toContain(`--color-${name}: ${value};`);
  });

  it("cada página lleva la imagen general, salvo las que tienen la suya", () => {
    expect(openGraph({ title: "Chollos", path: "/chollos" })).toMatchObject({ title: "Chollos · Chollista", siteName: "Chollista", images: [{ url: "/opengraph-image.png" }] });
    expect(openGraph({ title: "Guía", path: "/guias/g", image: { url: "/guias/g/imagen.png", alt: "Guía" } }).images).toEqual([{ url: "/guias/g/imagen.png", alt: "Guía", width: 1200, height: 630 }]);
    expect(openGraph({ title: "X", path: "/producto/x", ownImage: true })).not.toHaveProperty("images");
  });
});

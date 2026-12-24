import { describe, expect, it } from "vitest";
import { linksInText } from "@/lib/telegram/paste";

describe("mensaje pegado", () => {
  it("encuentra las direcciones, con o sin https, y les quita la puntuación", () => {
    expect(linksInText("Mira https://www.amazon.es/dp/B07XLML2YS?tag=x-21. Y (amzn.to/abc), o amazon.es/dp/B07XLML2YS!")).toEqual([
      "https://www.amazon.es/dp/B07XLML2YS?tag=x-21",
      "https://amzn.to/abc",
      "https://amazon.es/dp/B07XLML2YS",
    ]);
  });
  it("no repite ni inventa", () => {
    expect(linksInText("https://amzn.to/a https://amzn.to/a")).toEqual(["https://amzn.to/a"]);
    expect(linksInText("Cámara a 19,99 € en amazon.es hasta hoy")).toEqual([]);
    expect(linksInText("noamzn.to/abc")).toEqual([]);
  });
});

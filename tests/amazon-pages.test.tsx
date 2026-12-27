import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AmazonPages } from "@/components/amazon-pages";
import { amazonPages, amazonPageUrl } from "@/data/amazon-pages";

afterEach(() => vi.unstubAllEnvs());

describe("ofertas que elige Amazon", () => {
  it("los enlaces van a Amazon España con la etiqueta propia y conservan sus filtros", () => {
    for (const { path } of amazonPages) {
      const url = new URL(amazonPageUrl(path, "propia-21"));
      expect(url.origin).toBe("https://www.amazon.es");
      expect(url.searchParams.getAll("tag")).toEqual(["propia-21"]);
      expect(new URL(amazonPageUrl(path, null)).searchParams.has("tag")).toBe(false);
    }
    expect(new URL(amazonPageUrl("/s?rh=n%3A1", "propia-21")).searchParams.get("rh")).toBe("n:1");
  });

  it("van marcados como publicidad y no prometen precios ni rebajas", () => {
    vi.stubEnv("NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "propia-21");
    const html = renderToStaticMarkup(<AmazonPages />);
    expect(html.match(/rel="nofollow sponsored noopener"/g)).toHaveLength(amazonPages.length);
    expect(html).toContain("No las hemos revisado");
    expect(html).not.toMatch(/€|\d ?%|mejor precio|chollazo|gratis/i);
  });
});

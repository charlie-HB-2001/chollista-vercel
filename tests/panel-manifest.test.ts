import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { returnPath } from "@/lib/admin/config";

describe("panel instalado en el móvil", () => {
  const manifest = JSON.parse(readFileSync("public/panel.webmanifest", "utf8"));

  it("solo abre páginas del panel que existen, y sus iconos también", () => {
    for (const url of [manifest.start_url, manifest.share_target.action, ...manifest.shortcuts.map((s: { url: string }) => s.url)]) {
      expect(existsSync(`src/app/admin/(panel)${url.replace("/admin", "")}/page.tsx`), url).toBe(true);
    }
    for (const { src } of manifest.icons) expect(existsSync(`public${src}`) || existsSync(`src/app${src}`), src).toBe(true);
  });
});

describe("volver a la página pedida después de entrar", () => {
  it("guarda las páginas del panel con sus filtros", () => {
    expect(returnPath("/admin/preparar?texto=https%3A%2F%2Famzn.eu%2Fd%2Fabc")).toBe("/admin/preparar?texto=https%3A%2F%2Famzn.eu%2Fd%2Fabc");
  });

  it("nunca sale del panel ni vuelve a las pantallas de acceso", () => {
    for (const path of [undefined, "", "/admin", "/admin/entrar", "/admin/salir", "/admin/verificacion", "//otra.example/admin/", "https://otra.example/admin/x", "/admin/../chollos", "/admin/%2e%2e/chollos", "/admin/..\\..\\x", `/admin/buscar?q=${"x".repeat(2000)}`]) expect(returnPath(path), path).toBeNull();
  });
});

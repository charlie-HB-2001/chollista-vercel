import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const paths = ["/", "/chollos", "/chollos?q=zzzz", "/favoritos", "/guardados", "/lista#tapo-c200.anker-zolo-20000", "/categoria/cocina", "/categoria/tecnologia", "/producto/tapo-c200", "/producto/braun-recortadora-todo-en-uno-series-5", "/guias", "/guias/cuantos-vatios-cargador-usb-c", "/guias/recortadora-cuchilla-o-cabezales", "/ideas-para-reyes", "/herramientas", "/herramientas/detector-dropshipping", "/herramientas/consumo-electrico", "/herramientas/potencia-por-metro-cuadrado", "/herramientas/amigo-invisible", "/herramientas/amigo-invisible/papelito", "/herramientas/precio-por-unidad", "/sobre-nosotros", "/transparencia", "/aviso-legal", "/privacidad", "/no-existe", "/admin/entrar"];

for (const path of paths)
  test(`${path} cumple las normas WCAG 2.2 AA que se pueden comprobar solas`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });

for (const path of paths.filter((p) => /^\/herramientas\/[^/]+$/.test(p)))
  test(`${path} también las cumple con los desplegables abiertos, sin desbordarse`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    for (const summary of await page.locator("article summary").all()) await summary.click();
    // Se mide desde arriba, como en las demás: a media página, la cabecera fija tapa en parte lo que pasa por debajo y cuenta como botón pequeño.
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });

test("el resultado del detector de dropshipping cumple las normas WCAG 2.2 AA", async ({ page }) => {
  await page.goto("/herramientas/detector-dropshipping");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();
  await expect(page.getByRole("status")).toContainText("Muchas señales");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});

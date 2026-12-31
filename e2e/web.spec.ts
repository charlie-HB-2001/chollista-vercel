import { expect, test as base, type Page, type Request } from "@playwright/test";
import { amazonPages, amazonPageUrl } from "@/data/amazon-pages";
import { associateTag } from "@/lib/amazon";

/** Ninguna prueba sale a Amazon, y cualquier error de JavaScript en la página la hace fallar. */
const test = base.extend<{ vigilancia: void }>({
  vigilancia: [
    async ({ page, baseURL }, use) => {
      const errors: string[] = [];
      // Safari anota como error una precarga de Next (`_rsc`) cortada al cambiar de página. Es de la propia web: no es un fallo.
      const cutPrefetch = (message: string) => /[?&]_rsc=\S+ due to access control checks\.$/.test(message);
      page.on("pageerror", (e) => !cutPrefetch(e.message) && errors.push(e.message));
      await page.route((url) => url.origin !== baseURL, (route) => route.abort());
      await use();
      expect(errors, "errores de JavaScript en la página").toEqual([]);
    },
    { auto: true },
  ],
});

const names = (page: Page) => page.getByRole("main").getByRole("heading", { level: 3 });

/** Espera a que acaben las peticiones en curso. «networkidle» no sirve tras filtrar: se cumple una vez por carga y ya no vuelve a esperar. */
function trackRequests(page: Page) {
  const pending = new Set<Request>();
  let last = Date.now();
  page.on("request", (r) => {
    pending.add(r);
    last = Date.now();
  });
  const done = (r: Request) => {
    pending.delete(r);
    last = Date.now();
  };
  page.on("requestfinished", done);
  page.on("requestfailed", done);
  return () => expect.poll(() => pending.size === 0 && Date.now() - last > 500, { message: "peticiones en curso" }).toBe(true);
}

const results = (page: Page) => page.getByRole("region", { name: "Filtros" }).locator("[aria-live]");

test("la portada lleva a Chollos y a Favoritos", async ({ page, isMobile }) => {
  const nav = page.getByRole("navigation", { name: isMobile ? "Navegación rápida" : "Secciones y categorías" });
  for (const [name, path] of [["Chollos", "/chollos"], ["Favoritos", "/favoritos"]]) {
    await page.goto("/");
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(names(page).first()).toBeVisible();
  }
});

test("el interruptor de la portada resalta las tarjetas que tocan y dice si no hay ninguna", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Flash", exact: true }).click();
  // Los chollos de prueba no tienen fecha de fin ni rebaja comprobada: ninguno es flash.
  await expect(page.getByText("Ahora mismo no hay ningún chollo flash.")).toBeVisible();
  await expect(page.locator("[data-tarjeta=flash]")).toHaveAttribute("data-estado", "atenuada");
  await expect(page.locator("[data-tarjeta=flash]")).toContainText("Nuevo chollo");
  await page.getByRole("button", { name: "Mínimos", exact: true }).click();
  await expect(page.getByText("Ahora mismo no hay ningún mínimo histórico confirmado.")).toBeVisible();
  await page.getByRole("link", { name: "Explorar chollos" }).click();
  await expect(page).toHaveURL("/chollos");
});

test("con «reducir movimiento» la portada no se mueve", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.mouse.move(300, 300);
  await page.mouse.move(900, 500);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === "running").length)).toBe(0);
  expect(await page.locator("[data-depth]").evaluateAll((all) => all.map((e) => (e as HTMLElement).style.transform).join(""))).toBe("");
});

test("el buscador de una sección filtra, se guarda en la dirección y se borra", async ({ page }) => {
  const settled = trackRequests(page);
  await page.goto("/favoritos");
  const search = page.getByRole("searchbox", { name: "Buscar en Favoritos" });
  await expect(search).toBeEditable();
  const all = await results(page).innerText();

  await search.fill("anker");
  await expect(page).toHaveURL("/favoritos?q=anker");
  await expect(results(page)).not.toHaveText(all);
  await expect(names(page)).not.toHaveCount(0);
  for (const name of await names(page).allInnerTexts()) expect(name.toLowerCase()).toMatch(/anker|soundcore/);

  // Al filtrar, la lista se acorta y el pie precarga sus páginas: Safari da error si una recarga las corta.
  await settled();
  await page.reload();
  await expect(search).toHaveValue("anker");

  await search.fill("zzzzzz");
  await expect(page.getByText("No hemos encontrado productos")).toBeVisible();

  await page.getByRole("button", { name: "Borrar búsqueda" }).click();
  await expect(results(page)).toHaveText(all);
});

test("una categoría larga se amplía desde Favoritos sin perder el sitio con el teclado", async ({ page }) => {
  await page.goto("/favoritos");
  // Una tecla pulsada antes de que la página responda se perdería, como en cualquier web.
  await page.waitForLoadState("networkidle");
  const more = page.getByRole("button", { name: /^Ver los \d+ de Hogar$/ });
  const total = (await more.innerText()).match(/\d+/)![0];
  await more.press("Enter");
  await expect(page).toHaveURL(/categoria=hogar/);
  await expect(page.getByText(`${total} productos`, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hogar/ })).toBeInViewport();
  // El foco se queda en el listado: el siguiente tabulador entra en sus filtros.
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("main") !== null)).toBe(true);
});

test("la categoría elegida queda a la vista aunque la fila se desplace", async ({ page }) => {
  await page.goto("/favoritos?categoria=ninos-familia");
  await expect(page.getByRole("group", { name: "Filtrar por categoría" }).getByRole("button", { pressed: true })).toBeInViewport({ ratio: 1 });
});

test("una errata enseña lo más parecido y lo dice", async ({ page }) => {
  await page.goto("/favoritos?q=auricualres");
  await expect(names(page)).toHaveText([/Auriculares/]);
  await expect(page.getByText("No hay coincidencias exactas con «auricualres»")).toBeVisible();
});

test("la categoría se combina con la búsqueda y se puede limpiar", async ({ page }) => {
  await page.goto("/chollos?q=tapo");
  await expect(names(page)).toHaveCount(1);
  const categories = page.getByRole("group", { name: "Filtrar por categoría" });
  await categories.getByRole("button", { name: /^Tecnología/ }).click();
  await expect(page).toHaveURL(/categoria=tecnologia/);
  await expect(names(page)).toHaveCount(1);
  await categories.getByRole("button", { name: /^Belleza/ }).click();
  await expect(page.getByText("No hemos encontrado chollos")).toBeVisible();
  await page.getByRole("button", { name: "Limpiar filtros" }).first().click();
  await expect(page).toHaveURL("/chollos");
  await expect(names(page)).not.toHaveCount(0);
});

test("el buscador de toda la web encuentra un producto con el teclado", async ({ page, isMobile }) => {
  await page.goto("/");
  // En Safari, lo que se escribe mientras la página termina de cargar puede perderse.
  await page.waitForLoadState("networkidle");
  if (isMobile) await page.getByRole("button", { name: "Buscar productos" }).click();
  const search = page.getByRole("combobox", { name: "Buscar productos, marcas y ofertas" }).filter({ visible: true });
  await search.fill("tapo");
  const option = page.getByRole("option", { name: /Tapo C200/ }).first();
  await expect(option).toBeVisible();
  await search.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toHaveCount(1);
  await search.press("Enter");
  await expect(page).not.toHaveURL("/");
  await expect(page.getByRole("main")).toContainText("Tapo C200");
});

test("el buscador de toda la web también encuentra guías", async ({ page, isMobile }) => {
  await page.goto("/");
  // En Safari, lo que se escribe mientras la página termina de cargar puede perderse.
  await page.waitForLoadState("networkidle");
  if (isMobile) await page.getByRole("button", { name: "Buscar productos" }).click();
  const search = page.getByRole("combobox", { name: "Buscar productos, marcas y ofertas" }).filter({ visible: true });
  // Ningún producto habla de aviones: sin las guías no habría resultados.
  await search.fill("avión");
  const option = page.getByRole("option", { name: /Batería externa en el avión/ });
  await expect(option).toBeVisible();
  await expect(option).toHaveAttribute("aria-selected", "true");
  await search.press("Enter");
  await expect(page).toHaveURL("/guias/bateria-externa-avion");
});

test("el buscador de toda la web lleva a «Ideas para Reyes»", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  if (isMobile) await page.getByRole("button", { name: "Buscar productos" }).click();
  const search = page.getByRole("combobox", { name: "Buscar productos, marcas y ofertas" }).filter({ visible: true });
  await search.fill("regalo");
  await expect(page.getByRole("option", { name: /Ideas para Reyes/ })).toBeVisible();
  await search.fill("reyes");
  await expect(page.getByRole("option", { name: /Ideas para Reyes/ })).toHaveAttribute("aria-selected", "true");
  await search.press("Enter");
  await expect(page).toHaveURL("/ideas-para-reyes");
});

test("la ficha lleva al producto en Amazon con la etiqueta propia", async ({ page }) => {
  await page.goto("/producto/tapo-c200");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tapo C200");
  // Solo se lee el enlace: abrirlo contaría como visita de afiliado.
  const link = page.getByRole("main").getByRole("link", { name: /Amazon.*pestaña nueva/ }).first();
  await expect(link).toHaveAttribute("href", new RegExp(`^https://www\\.amazon\\.es/dp/[A-Z0-9]{10}\\?tag=${associateTag()}$`));
  await expect(link).toHaveAttribute("rel", /sponsored/);
});

const fixed = amazonPages.map((p) => amazonPageUrl(p.path));

// check:site revisa el HTML de todas las páginas. Estas listas se pintan en el navegador y no están en él.
for (const path of ["/guardados", "/lista#tapo-c200.soundcore-p31i-anker", "/favoritos?q=crema", "/chollos?q=tapo"])
  test(`${path}: los enlaces a Amazon llevan la etiqueta propia, la marca de patrocinado y el aviso`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("chollista:guardados", JSON.stringify(["p-soundcore-p31i"])));
    await page.goto(path);
    // La lista entera se cambia por la filtrada cuando la página responde.
    await page.waitForLoadState("networkidle");
    const main = page.getByRole("main");
    const links = main.locator('a[href*="amazon."]');
    await expect(links).not.toHaveCount(0);
    for (const { href, rel } of await links.evaluateAll((all) => all.map((a) => ({ href: a.getAttribute("href"), rel: a.getAttribute("rel") })))) {
      if (!fixed.includes(href!)) expect(href).toMatch(new RegExp(`^https://www\\.amazon\\.es/dp/[A-Z0-9]{10}\\?tag=${associateTag()}$`));
      expect(rel).toBe("nofollow sponsored noopener");
    }
    await expect(main.locator("[data-aviso-afiliado]").first()).toBeVisible();
  });

test("Chollos ofrece siempre las ofertas de Amazon, aunque la búsqueda no encuentre nada", async ({ page }) => {
  await page.goto("/chollos?q=cuchillos");
  await expect(page.getByText("No hemos encontrado chollos")).toBeVisible();
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: "Ofertas que elige Amazon" }) }).last();
  await expect(section.getByRole("link")).toHaveCount(amazonPages.length);
  expect(await section.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(fixed);
});

test("al pulsar «Ver en Amazon» solo se avisa del producto y de la página", async ({ page }) => {
  await page.goto("/chollos?q=tapo");
  await page.waitForLoadState("networkidle");
  // El enlace no llega a abrirse: contaría como visita de afiliado.
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), true));
  const sent = page.waitForRequest("**/api/pulsaciones");
  await page.getByRole("main").locator("a[data-producto]").filter({ visible: true }).first().click();
  const request = await sent;
  expect(request.postDataJSON()).toEqual({ slug: "tapo-c200", page: "/chollos" });
  expect((await request.response())?.status()).toBe(204);
});

test("una búsqueda sin resultados propone lo que se le parece en el resto de la web", async ({ page }) => {
  await page.goto("/chollos?q=cuchillos");
  await expect(page.getByText("No hemos encontrado chollos")).toBeVisible();
  await page.getByRole("link", { name: /Cuchillos mondadores/ }).click();
  await expect(page).toHaveURL("/producto/arcos-cuchillos-mondadores-6");
});

test("un producto retirado propone otros parecidos, y si no los hay, las categorías", async ({ page }) => {
  await page.goto("/producto/cuchillos-que-ya-no-estan");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Este producto no está en Chollista");
  await expect(page.getByRole("main").getByRole("link", { name: /Cuchillos mondadores/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.goto("/producto/zzzzzz");
  await expect(page.getByRole("heading", { name: "Mira por categorías" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Cocina" })).toBeVisible();
});

for (const path of ["/producto/tapo-c200", "/guias/irrigador-dental", "/ideas-para-reyes"])
  test(`${path} se puede compartir y tiene su imagen`, async ({ page, request }) => {
    await page.addInitScript(() => {
      // Sin menú del sistema y con un portapapeles de mentira, para que valga en todos los navegadores.
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => void (document.title = text) } });
    });
    await page.goto(path);
    await page.getByRole("button", { name: /^Compartir/ }).click();
    const menu = page.getByRole("dialog", { name: /^Compartir/ });
    // Solo se leen los enlaces: no se abren WhatsApp ni Telegram.
    const message = new URL((await menu.getByRole("link", { name: "WhatsApp" }).getAttribute("href"))!);
    expect(message.searchParams.get("text")).toMatch(new RegExp(`\\nhttp://localhost:\\d+${path}$`));
    const telegram = new URL((await menu.getByRole("link", { name: "Telegram" }).getAttribute("href"))!);
    expect(new URL(telegram.searchParams.get("url")!).pathname).toBe(path);
    await menu.getByRole("button", { name: "Copiar enlace" }).click();
    await expect(menu.getByRole("button", { name: "Enlace copiado" })).toBeVisible();
    // Se comparte nuestra página, no el enlace de afiliado.
    await expect(page).toHaveTitle(new RegExp(`^http://localhost:\\d+${path}$`));

    const image = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
    const response = await request.get(image.pathname + image.search);
    expect(response.headers()["content-type"]).toBe("image/png");
  });

// Una prueba por ficha: Safari anota como error una precarga cortada al cambiar de página.
for (const path of ["/producto/tapo-c200", "/producto/lefant-m1"])
  test(`${path}: en un móvil pequeño, «Ver en Amazon» se ve sin bajar`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "Solo pasa en pantallas pequeñas");
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    const button = await page.getByRole("main").getByRole("link", { name: /^Ver en Amazon/ }).first().boundingBox();
    const bar = await page.getByRole("navigation", { name: "Navegación rápida" }).boundingBox();
    expect(button!.y + button!.height).toBeLessThanOrEqual(bar!.y);
  });

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("los botones de la lista de guías llevan a su categoría", async ({ page }) => {
    await page.goto("/guias");
    await page.getByRole("navigation", { name: "Categorías de las guías" }).getByRole("link", { name: /^Cocina/ }).click();
    await expect(page).toHaveURL("/guias#cocina");
    await expect(page.getByRole("heading", { level: 2, name: "Cocina" })).toBeInViewport();
  });
});

test("la respuesta rápida de una guía baja a sus productos", async ({ page }) => {
  await page.goto("/guias/bateria-externa-avion");
  await page.getByRole("link", { name: "Ver los 2 productos" }).click();
  await expect(page.getByRole("heading", { name: "Productos relacionados" })).toBeInViewport();
});

test("en móvil, el menú lleva a las categorías y a las herramientas", async ({ page, isMobile }) => {
  test.skip(!isMobile, "En escritorio las categorías están siempre a la vista");
  await page.goto("/");
  const open = page.getByRole("button", { name: "Menú", exact: true });
  await open.click();
  const menu = page.getByRole("dialog", { name: "Menú" });
  await menu.getByRole("link", { name: /^Cocina/ }).click();
  await expect(page).toHaveURL("/categoria/cocina");
  await expect(menu).toBeHidden();
  await open.click();
  await menu.getByRole("link", { name: "Herramientas" }).click();
  await expect(page).toHaveURL("/herramientas");
  await expect(menu).toBeHidden();
});

test("un producto se guarda, se conserva al volver y se puede quitar", async ({ page }) => {
  // Safari anota como error de JavaScript una precarga cortada al cambiar de página.
  const visit = async (path: string) => {
    await page.waitForLoadState("networkidle");
    await page.goto(path);
  };
  await visit("/guardados");
  await expect(page.getByText("Todavía no has guardado nada")).toBeVisible();

  await visit("/producto/tapo-c200");
  await page.getByRole("button", { name: /^Guardar .*Tapo C200/ }).first().click();
  await expect(page.getByRole("button", { name: /^Guardado .*Tapo C200/ })).toHaveAttribute("aria-pressed", "true");
  await visit("/producto/soundcore-p31i-anker");
  await page.getByRole("button", { name: /^Guardar .*P31i/ }).first().click();

  await visit("/guardados");
  await expect(names(page)).toHaveText([/P31i/, /Tapo C200/]);
  await page.getByRole("main").getByRole("button", { name: /^Guardar .*P31i/ }).click();
  await expect(names(page)).toHaveText([/Tapo C200/]);
  await page.getByRole("button", { name: "Vaciar la lista" }).click();
  await page.getByRole("button", { name: "Sí, vaciar" }).click();
  await expect(page.getByText("Todavía no has guardado nada")).toBeVisible();
});

test("una lista guardada se comparte y otra persona la abre y la guarda", async ({ page, browser }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    localStorage.setItem("chollista:guardados", JSON.stringify(["p-soundcore-p31i", "no-existe"]));
  });
  await page.goto("/guardados");
  await page.getByRole("button", { name: "Compartir lista" }).click();
  const href = await page.getByRole("dialog").getByRole("link", { name: "Telegram" }).getAttribute("href");
  const url = new URL(href!).searchParams.get("url")!;

  const other = await (await browser.newContext()).newPage();
  await other.goto(url);
  await expect(names(other)).toHaveText([/P31i/]);
  await other.getByRole("button", { name: "Guardar en mi lista" }).click();
  await expect(other.getByRole("button", { name: "En tu lista" })).toBeDisabled();
  await other.goto(new URL("/guardados", url).toString());
  await expect(names(other)).toHaveText([/P31i/]);
});

test("el hueco de anuncios sale en la portada y en las guías, y no donde hay listados de productos", async ({ page }) => {
  const ad = page.getByRole("complementary", { name: /^(De Chollista|Publicidad de )/ });
  for (const [path, count] of [["/", 1], ["/guias", 1], ["/guias/irrigador-dental", 1], ["/chollos", 0], ["/favoritos", 0], ["/categoria/cocina", 0], ["/producto/tapo-c200", 0]] as const) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(ad, path).toHaveCount(count);
    await expect(ad.locator('a[href*="amazon."]')).toHaveCount(0);
  }
});

test("de la ficha a su guía y de la guía a otra ficha", async ({ page }) => {
  await page.goto("/producto/anker-zolo-20000");
  await page.getByRole("main").getByRole("link", { name: /cargador USB-C/ }).click();
  await expect(page).toHaveURL("/guias/cuantos-vatios-cargador-usb-c");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("vatios");
  await page.getByRole("main").getByRole("link", { name: "Cargador Anker Nano II 65 W", exact: true }).click();
  await expect(page).toHaveURL(/\/producto\//);
});

for (const path of ["/", "/chollos", "/favoritos", "/guardados", "/producto/tapo-c200", "/producto/braun-recortadora-todo-en-uno-series-5", "/guias", "/guias/cuantos-vatios-cargador-usb-c", "/ideas-para-reyes", "/herramientas", "/herramientas/detector-dropshipping", "/herramientas/consumo-electrico", "/herramientas/potencia-por-metro-cuadrado", "/herramientas/amigo-invisible", "/herramientas/precio-por-unidad"])
  test(`${path} no se desborda a lo ancho`, async ({ page }) => {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

/** Lo que se envía al servidor desde que se llama. */
const watchSent = (page: Page) => {
  const sent: string[] = [];
  page.on("request", (r) => r.method() !== "GET" && sent.push(r.url()));
  return sent;
};

test("la dirección antigua de las calculadoras lleva a Herramientas, con un botón para cada una", async ({ page }) => {
  await page.goto("/calculadoras");
  await expect(page).toHaveURL("/herramientas");
  for (const [name, title] of [["Detector de dropshipping", /Detector de dropshipping/], ["Consumo eléctrico", /consumo eléctrico/], ["Potencia por m²", /potencia por metro/], ["Amigo invisible", /amigo invisible/], ["Precio por unidad", /precio por unidad/]] as const) {
    await page.getByRole("main").getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    // Se vuelve sin recargar: Safari anota como error de JavaScript las precargas que corta una recarga.
    await page.goBack();
    await expect(page).toHaveURL("/herramientas");
  }
});

test("la calculadora de consumo hace la cuenta con coma decimal y no envía nada", async ({ page }) => {
  await page.goto("/herramientas/consumo-electrico");
  await page.waitForLoadState("networkidle");
  const sent = watchSent(page);
  const tool = page.getByRole("region", { name: "Consumo eléctrico", exact: true });
  const result = tool.getByRole("status");
  await expect(result).toContainText("27,00 €");
  await tool.getByLabel("Potencia").fill("2.000");
  await tool.getByLabel("Precio de la luz").fill("0,20");
  await expect(result).toContainText("48,00 €");
  await expect(result).toContainText("240 kWh");
  await tool.getByText("Lavadora", { exact: true }).first().click();
  await tool.getByLabel("Consumo", { exact: false }).last().fill("50");
  await expect(result).toContainText("Cada lavado: 0,10 €");
  await tool.getByText("Calefactor", { exact: true }).first().click();
  await expect(result).toContainText("48,00 €");
  expect(sent).toEqual([]);
});

test("el detector de dropshipping puntúa lo que se contesta y no envía nada", async ({ page }) => {
  await page.goto("/herramientas/detector-dropshipping");
  await page.waitForLoadState("networkidle");
  const sent = watchSent(page);
  const tool = page.getByRole("region", { name: "Detector de dropshipping" });
  const link = tool.getByLabel("Pega el enlace del producto de Amazon");
  await link.fill("https://amazon.es.ofertas.example/dp/B0ABCDEF12");
  await expect(tool.getByText("Ese enlace no es de Amazon.")).toBeVisible();
  await link.fill("https://www.amazon.es/Generico-Cepillo-Limpieza-Electrico/dp/B0ABCDEF12?tag=otra-21");
  await expect(tool.getByLabel("Producto", { exact: true })).toHaveValue("Generico Cepillo Limpieza Electrico");
  await expect(tool.getByRole("link", { name: /Abrir la ficha/ })).toHaveAttribute("href", /dp\/B0ABCDEF12\?tag=chollista0b-21$/);
  await expect(tool.getByRole("status")).toContainText("Aún no hay resultado");
  const pick = (group: string, option: string) => tool.getByRole("group", { name: group }).getByText(option, { exact: true }).click();
  await pick("¿Quién lo vende?", "Otra tienda");
  await pick("¿Quién lo envía?", "El vendedor");
  await pick("¿Cuánto tarda en llegar?", "Más de 10 días");
  await pick("¿Dónde está el vendedor?", "Fuera de la UE");
  await tool.getByRole("textbox", { name: "En Amazon (€)" }).fill("30");
  await tool.getByLabel("En la otra tienda").fill("7,50");
  await expect(tool.getByText("En Amazon cuesta 4 veces lo que en la otra tienda.")).toBeVisible();
  await expect(tool.getByRole("status")).toContainText("Muchas señales de dropshipping");
  await expect(tool.getByRole("status")).toContainText("84 de 100");
  await pick("¿Quién lo vende?", "Amazon");
  await expect(tool.getByRole("status")).toContainText("No parece dropshipping");
  expect(sent).toEqual([]);
});

test("las explicaciones del detector están en la página, cerradas hasta que se pulsan", async ({ page }) => {
  await page.goto("/herramientas/detector-dropshipping");
  const text = page.getByText("Es vender algo que no se tiene.", { exact: false });
  await expect(text).toBeAttached();
  await expect(text).toBeHidden();
  await page.getByText("Qué es el dropshipping", { exact: true }).click();
  await expect(text).toBeVisible();
});

// Una prueba por herramienta: abrir un desplegable baja la página y precarga otras, y Safari da error si se cambia de página en ese momento.
for (const slug of ["consumo-electrico", "potencia-por-metro-cuadrado", "amigo-invisible", "precio-por-unidad"])
  test(`en /herramientas/${slug}, los textos largos salen cerrados y el teclado los abre`, async ({ page }) => {
    await page.goto(`/herramientas/${slug}`);
    await page.waitForLoadState("networkidle");
    const blocks = page.locator("article details");
    expect(await blocks.count()).toBeGreaterThan(2);
    await expect(page.locator("article details[open]")).toHaveCount(0);
    const faqs = blocks.filter({ has: page.getByText("Preguntas frecuentes", { exact: true }) });
    await faqs.locator("summary").press("Enter");
    await expect(faqs.getByRole("heading", { level: 3 }).first()).toBeVisible();
  });

test("la calculadora de potencia sirve para calor y para frío", async ({ page }) => {
  await page.goto("/herramientas/potencia-por-metro-cuadrado");
  await page.waitForLoadState("networkidle");
  const tool = page.getByRole("region", { name: "Potencia por m²" });
  await expect(tool.getByRole("status")).toContainText("1.500 W");
  await tool.getByText("Enfriar").click();
  await tool.getByLabel("Superficie").fill("20");
  await expect(tool.getByRole("status")).toContainText("1.950");
  await tool.getByText("Mucho, sur").click();
  await expect(tool.getByRole("status")).toContainText("2.250");
});

test("la calculadora de envases dice cuál sale mejor", async ({ page }) => {
  await page.goto("/herramientas/precio-por-unidad");
  await page.waitForLoadState("networkidle");
  const tool = page.getByRole("region", { name: "Precio por unidad" });
  await expect(tool.getByRole("status")).toContainText("Sale mejor el envase A");
  await expect(tool.getByRole("status")).toContainText("Envase B: 0,30 € por lavado, un 50 % más");
  await tool.getByText("Peso", { exact: true }).click();
  await tool.getByRole("group", { name: "Envase B" }).getByLabel("Gramos").fill("500");
  await expect(tool.getByRole("status")).toContainText("18,00 € por kilo");
});

test("el amigo invisible reparte los nombres, no los envía y sobrevive a una recarga", async ({ page, browser }) => {
  await page.goto("/herramientas/amigo-invisible");
  await page.waitForLoadState("networkidle");
  const sent = watchSent(page);
  await page.getByLabel(/Quién participa/).fill("Ana\nLuis");
  await page.getByRole("button", { name: "Sortear" }).click();
  await expect(page.getByText("Hacen falta al menos 3 nombres.")).toBeVisible();
  await page.getByLabel(/Quién participa/).fill("Ana\nLuis\nMarta Núñez\nPablo");
  await page.getByLabel(/Presupuesto/).fill("Hasta 20 €");
  await page.getByLabel("Una persona").selectOption("Ana");
  await page.getByLabel("La otra persona").selectOption("Luis");
  await page.getByRole("button", { name: "Añadir" }).click();
  await page.getByRole("button", { name: "Sortear" }).click();
  await expect(page.getByText("Sorteo hecho")).toBeInViewport();
  await page.reload();
  const links = page.getByRole("link", { name: /por WhatsApp/ });
  await expect(links).toHaveCount(4);

  const receivers: string[] = [];
  for (const href of await links.evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) {
    const url = new URL(href).searchParams.get("text")!.match(/https?:\S+$/)![0];
    expect(url).not.toMatch(/Ana|Luis|Marta|Pablo/);
    // Cada persona lo abre en su móvil. Además, con varias pestañas en una misma sesión de Firefox,
    // Playwright a veces se queda esperando una carga que ya ha terminado.
    const device = await browser.newContext();
    const slip = await device.newPage();
    await slip.goto(new URL(url).pathname + new URL(url).hash);
    const giver = (await slip.getByText(/^Hola, /).innerText()).replace("Hola, ", "");
    await slip.getByRole("button", { name: "Ver a quién regalo" }).click();
    await expect(slip.getByText("Presupuesto: Hasta 20 €")).toBeVisible();
    const receiver = await slip.locator("p.text-heading").innerText();
    expect(receiver).not.toBe(giver);
    expect([giver, receiver].sort().join()).not.toBe("Ana,Luis");
    receivers.push(receiver);
    await device.close();
  }
  expect(receivers.sort()).toEqual(["Ana", "Luis", "Marta Núñez", "Pablo"]);
  expect(sent).toEqual([]);
  await page.getByRole("button", { name: "Hacer otro sorteo" }).click();
  await page.getByRole("button", { name: "Sí, empezar otro" }).click();
  await expect(page.getByRole("button", { name: "Sortear" })).toBeVisible();
});

test("sin sesión, el panel solo enseña la entrada y no se indexa", async ({ page }) => {
  for (const path of ["/admin", "/admin/productos", "/admin/revision", "/admin/accesos", "/admin/no-existe"]) {
    const response = await page.goto(path);
    await expect(page, path).toHaveURL("/admin/entrar");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    // Safari anota como error de JavaScript una precarga cortada al cambiar de página.
    await page.waitForLoadState("networkidle");
  }
});

test("las tablas de las guías caben en un móvil estrecho sin deslizarlas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  // Una de cada clase: frases, cuatro columnas de datos cortos y dos columnas.
  for (const slug of ["irrigador-dental", "cuantos-vatios-cargador-usb-c", "camara-vigilancia-casa-normas"]) {
    await page.goto(`/guias/${slug}`);
    // Safari da error si se cambia de página mientras termina de cargar.
    await page.waitForLoadState("networkidle");
    const table = page.getByRole("main").getByRole("table").first();
    await expect(table).toBeVisible();
    expect(await table.evaluate((t) => t.parentElement!.scrollWidth - t.parentElement!.clientWidth), slug).toBe(0);
  }
  await page.goto("/guias/irrigador-dental");
  await expect(page.getByRole("table").getByText("De sobremesa:").first()).toBeVisible();
});

test("el RSS no se ve en la web: lo leen los lectores de noticias y un navegador acaba en Chollos", async ({ page, request }) => {
  const feed = await request.get("/chollos/rss.xml");
  expect(feed.status()).toBe(200);
  expect(feed.headers()["content-type"]).toContain("application/rss+xml");
  expect(feed.headers()["x-robots-tag"]).toBe("noindex");
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Sitemap: \S+\/sitemap\.xml\nSitemap: \S+\/chollos\/rss\.xml/);

  await page.goto("/chollos/rss.xml");
  await expect(page).toHaveURL("/chollos");
  await expect(page.locator('a[href*="rss.xml"]')).toHaveCount(0);
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveCount(1);
  await page.waitForLoadState("networkidle");
});

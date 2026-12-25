import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Código de 6 cifras de una aplicación de autenticación (RFC 6238). */
function totp(secret: string): string {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))).update(counter).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET!;
const CHANNEL = { id: -1001234567890, type: "channel", title: "Canal de prueba" };
const ASIN = "B0PRUEBA01";

test.describe.configure({ mode: "serial" });
let page: Page;
const errors: string[] = [];

test.beforeAll(async ({ browser }) => {
  // Un contexto propio: axe no admite las páginas sueltas.
  page = await (await browser.newContext()).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  // Nada sale a Amazon ni a Telegram.
  await page.route((url) => url.hostname !== "localhost", (route) => route.abort());
});
test.afterEach(() => expect(errors, "errores de JavaScript en la página").toEqual([]));
test.afterAll(() => page.context().close());

// Next.js conserva oculta la página anterior: solo cuenta lo que se ve.
const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
const link = (name: string | RegExp) => page.getByRole("link", { name }).filter({ visible: true });
const field = (label: string | RegExp) => page.getByLabel(label, { exact: true }).filter({ visible: true });

const telegram = (update: object, secret = SECRET) => page.request.post("/api/telegram", { data: update, headers: { "X-Telegram-Bot-Api-Secret-Token": secret } });
/** Mensajes que el bot ha enviado a un chat, sacados del Telegram falso. */
const sentTo = (chat: number): string[] =>
  readFileSync(process.env.TELEGRAM_FALSO!, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)).filter((m) => m.method === "sendMessage" && m.chat_id === chat).map((m) => m.text);
const message = (id: number, text: string, url: string) => ({
  update_id: 100 + id,
  channel_post: { message_id: id, chat: CHANNEL, date: Math.floor(Date.now() / 1000), text: `${text} ${url}`, entities: [{ type: "url", offset: text.length + 1, length: url.length }] },
});

test("se entra con contraseña y segundo factor", async () => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/entrar/);
  await field("Correo").fill(process.env.PANEL_EMAIL!);
  await field("Contraseña").fill("incorrecta-del-todo");
  await button("Entrar").click();
  await expect(page.getByRole("status").filter({ hasText: /\S/ }).first()).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/entrar/);

  await field("Contraseña").fill(process.env.PANEL_PASSWORD!);
  await button("Entrar").click();
  await expect(page).toHaveURL(/\/admin\/verificacion/);
  // Con la contraseña sola no se ve nada del panel.
  await page.goto("/admin/productos");
  await expect(page).toHaveURL(/\/admin\/verificacion/);

  await button("Configurar el código").click();
  await page.getByText("No puedo escanearlo").click();
  const secret = (await page.locator("details .font-mono").innerText()).trim();
  await field("Código de 6 cifras").fill(totp(secret));
  await button("Continuar").click();
  await expect(page.getByRole("heading", { level: 1, name: "Resumen" })).toBeVisible();
});

test("un canal no puede enviar mensajes hasta que el propietario lo autoriza", async () => {
  expect((await telegram(message(1, "Sin clave", "https://www.amazon.es/dp/B07XLML2YS"), "otra")).status()).toBe(401);
  const joined = { update_id: 1, my_chat_member: { chat: CHANNEL, new_chat_member: { status: "administrator" } } };
  expect((await telegram(joined)).status()).toBe(200);
  expect((await telegram(message(2, "Antes de autorizar", "https://www.amazon.es/dp/B07XLML2YS"))).status()).toBe(200);
  await page.goto("/admin/revision");
  await expect(page.getByText("No hay mensajes por revisar")).toBeVisible();
  await page.goto("/admin/revision?estado=todos");
  await expect(page.getByText("Todavía no ha llegado ningún mensaje")).toBeVisible();

  await page.goto("/admin/fuentes");
  await expect(page.getByText("Lista para guardar mensajes")).toBeVisible();
  const creator = page.locator("section").filter({ has: page.getByRole("heading", { name: "Añadir un creador" }) });
  await creator.getByLabel("Nombre").fill("Creadora de prueba");
  await creator.getByLabel("Permiso escrito").fill("Acuerdo de prueba");
  await creator.getByRole("button", { name: "Añadir creador" }).click();
  await expect(page.getByText("Con permiso anotado")).toBeVisible();

  await page.locator("summary").filter({ hasText: CHANNEL.title }).click();
  const channel = page.getByRole("form", { name: `Editar ${CHANNEL.title}` });
  await channel.getByLabel("Creador").selectOption({ label: "Creadora de prueba" });
  await channel.getByLabel("Estado").selectOption({ label: "Autorizado" });
  // Las pruebas siguientes recorren la revisión manual, que sigue disponible.
  await channel.getByLabel("Publicar solo, sin revisión").uncheck();
  await channel.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText(/Autorizado el/)).toBeVisible();
});

test("un mensaje se convierte en un producto y en un chollo que se ve en la web", async () => {
  expect((await telegram(message(3, "Báscula de prueba hasta mañana", `https://www.amazon.es/dp/${ASIN}?tag=otra-21`))).status()).toBe(200);
  // El análisis va después de responder a Telegram.
  await expect(async () => {
    await page.goto("/admin/revision");
    await expect(page.getByText("El producto no está en el catálogo")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await link(/Báscula de prueba/).click();
  await link(/Crea su ficha/).click();

  await expect(field(/ASIN o dirección/)).toHaveValue(ASIN);
  await field("Título").fill("Báscula inventada");
  await field("Descripción").fill("Texto de prueba.");
  await field("Categoría").selectOption({ index: 1 });
  await button("Crear producto").click();
  await expect(page.getByText("Para publicar su chollo, comprueba el enlace")).toBeVisible();

  await field("Qué has comprobado").fill("Prueba automática");
  await field(/He abierto la ficha/).check();
  await field("Activar también el producto").check();
  await button("Marcar como verificado").click();
  await expect(page.getByText("Este producto ya se puede publicar")).toBeVisible();
  await page.getByText("Este producto ya se puede publicar").getByRole("link").click();

  await expect(field("Producto").locator("option:checked")).toHaveText(`Báscula inventada (${ASIN})`);
  await field("Titular").fill("Chollo de la báscula");
  await field("Categoría").selectOption({ index: 1 });
  await button(/Según el mensaje/).click();
  await button("Aprobar y publicar").click();
  await expect(page.getByText("Aprobado", { exact: true }).filter({ visible: true })).toBeVisible();

  await page.goto("/chollos");
  const card = page.locator("article").filter({ hasText: "Chollo de la báscula" });
  await expect(card).toContainText("Termina mañana a las 23:59");
  const amazon = new URL((await card.getByRole("link", { name: /Ver en Amazon/ }).getAttribute("href"))!);
  expect(amazon.pathname).toBe(`/dp/${ASIN}`);
  expect(amazon.searchParams.get("tag")).not.toBe("otra-21");
});

test("lo que envía el grupo y lo que publica un canal van solos a Favoritos, señalados, y se pueden retirar", async () => {
  const send = (id: number, chat: object, text: string, key: "message" | "channel_post") => {
    const url = /https\S+/.exec(text)![0];
    return telegram({ update_id: 500 + id, [key]: { message_id: id, chat, date: Math.floor(Date.now() / 1000), text, entities: [{ type: "url", offset: text.indexOf(url), length: url.length }], ...(key === "message" && { from: { id: 1, is_bot: false } }) } });
  };
  const group = { id: -500600, type: "supergroup", title: "Grupo de prueba" };
  const channel = { id: -500700, type: "channel", title: "Canal automático" };
  const url = "https://www.amazon.es/Botella-Termica-Inventada/dp/B0GRUPO001";
  const ask = (id: number) => send(id, group, url, "message");
  const path = "/producto/botella-termica-inventada-b0grupo001";
  for (const [i, chat] of [group, channel].entries()) expect((await telegram({ update_id: 500 + i, my_chat_member: { chat, new_chat_member: { status: "administrator" } } })).status()).toBe(200);
  expect((await ask(10)).status()).toBe(200);
  // Se visita antes de que exista: la respuesta guardada no puede taparla después.
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Botella Termica Inventada" })).toHaveCount(0);

  for (const chat of [group, channel]) {
    await page.goto("/admin/fuentes");
    await page.locator("summary").filter({ hasText: chat.title }).click();
    const form = page.getByRole("form", { name: `Editar ${chat.title}` });
    if (chat === group) await expect(form.getByLabel("Creador")).toHaveCount(0);
    else {
      await form.getByLabel("Creador").selectOption({ label: "Creadora de prueba" });
      await expect(form.getByLabel("Publicar solo, sin revisión")).toBeChecked();
    }
    await form.getByLabel("Estado").selectOption({ label: "Autorizado" });
    await form.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(/(Grupo|Canal) guardado\./)).toBeVisible();
  }

  expect((await ask(11)).status()).toBe(200);
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Botella Termica Inventada" })).toBeVisible();
  await expect(page.getByText("Propuesto por nuestros usuarios", { exact: false }).first()).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/ficha.png` });
  await page.waitForLoadState("networkidle");

  expect((await send(12, channel, "Freidora de aire inventada por 39,99 €\nhttps://www.amazon.es/dp/B0CANAL001", "channel_post")).status()).toBe(200);
  await expect(async () => {
    await page.goto("/favoritos?q=inventada");
    await expect(page.getByRole("link", { name: "Freidora de aire inventada", exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByText("Visto en Telegram", { exact: true })).toBeVisible();
  await expect(page.getByText("Propuesto por nuestros usuarios", { exact: true })).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/favoritos.png` });
  await page.waitForLoadState("networkidle");
  await page.goto("/chollos?q=inventada");
  await expect(page.getByRole("link", { name: "Freidora de aire inventada", exact: true })).toHaveCount(0);
  await page.waitForLoadState("networkidle");

  // Dos productos en un mismo mensaje del grupo: se publican los dos.
  const several = ["Manta-de-sofa-inventada/dp/B0GRUPO002", "Cafetera-de-viaje-inventada/dp/B0GRUPO003"].map((p) => `https://www.amazon.es/${p}`);
  const both = several.join("\n");
  const twice = { update_id: 530, message: { message_id: 30, chat: group, from: { id: 1, is_bot: false }, date: 1, text: both, entities: several.map((u) => ({ type: "url", offset: both.indexOf(u), length: u.length })) } };
  for (let i = 0; i < 2; i++) expect((await telegram(twice)).status()).toBe(200);
  for (const [name, asin] of [["Manta de sofa inventada", "b0grupo002"], ["Cafetera de viaje inventada", "b0grupo003"]]) {
    await page.goto(`/producto/${name.toLowerCase().replaceAll(" ", "-")}-${asin}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  expect(sentTo(group.id).at(-1)).toMatch(/Ya en Chollista:\n• Manta de sofa inventada\n[\s\S]*• Cafetera de viaje inventada\n/);

  // Las consultas leen lo mismo que la web, también lo que se acaba de añadir. En privado no hace falta autorizar nada.
  const say = async (id: number, chat: object, text: string) => expect((await telegram({ update_id: 540 + id, message: { message_id: 40 + id, chat, from: { id: 1, is_bot: false }, date: 1, text } })).status()).toBe(200);
  const direct = { id: 77, type: "private" };
  await say(1, group, "/ultimos@Chollista_Bot");
  expect(sentTo(group.id).at(-1)).toMatch(/Lo último en Chollista:\n• (Manta de sofa|Cafetera de viaje) inventada/);
  await say(2, direct, "cafetera de viaje inventada");
  expect(sentTo(direct.id)).toEqual([expect.stringContaining("/producto/cafetera-de-viaje-inventada-b0grupo003")]);
  const answers = sentTo(group.id).length;
  await say(3, group, "/ultimos@OtroBot");
  await say(4, { ...group, id: -500601 }, "/ultimos");
  expect(sentTo(group.id)).toHaveLength(answers);
  expect(sentTo(-500601)).toEqual([]);

  // Un administrador corrige y quita contestando al mensaje del bot; otra persona no puede.
  const last = () => sentTo(group.id).at(-1)!;
  const order = async (id: number, from: number, text: string, answered: string) =>
    expect((await telegram({ update_id: 560 + id, message: { message_id: 60 + id, chat: group, from: { id: from, is_bot: false }, date: 1, text, reply_to_message: { from: { id: 123456789, is_bot: true }, text: answered } } })).status()).toBe(200);
  const list = sentTo(group.id).find((t) => t.startsWith("Ya en Chollista:"))!;
  await order(1, 2, "/quitar 1", list);
  expect(last()).toContain("Solo quien administra el grupo");
  await order(2, 1, "/nombre 1 Mantita polar inventada", list);
  expect(last()).toContain("Nombre corregido: Mantita polar inventada");
  await page.goto("/producto/manta-de-sofa-inventada-b0grupo002");
  await expect(page.getByRole("heading", { level: 1, name: "Mantita polar inventada" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const corrected = last();
  await order(4, 1, "/categoria tecnología", corrected);
  expect(last()).toBe("Mantita polar inventada está ahora en «Tecnología».");
  await page.goto("/favoritos?categoria=tecnologia&q=mantita");
  await expect(page.getByRole("link", { name: "Mantita polar inventada", exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await order(3, 1, "/quitar", corrected);
  expect(last()).toContain("Quitado de Chollista: Mantita polar inventada");
  await page.goto("/producto/manta-de-sofa-inventada-b0grupo002");
  await expect(page.getByRole("heading", { name: "Este producto no está en Chollista" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Archivarla la quita de la web, y el grupo no puede volver a publicarla.
  await page.goto("/admin/productos?q=B0GRUPO001");
  await link(/Botella Termica Inventada/).first().click();
  await field("Estado").selectOption({ label: "Archivado" });
  await button("Guardar").first().click();
  await expect(page.getByRole("status").filter({ hasText: /guardad/i }).first()).toBeVisible();
  expect((await ask(13)).status()).toBe(200);
  await page.goto("/favoritos?q=termica+inventada");
  await expect(page.getByRole("link", { name: "Botella Termica Inventada", exact: true })).toHaveCount(0);

  // Desde la lista de lo llegado por Telegram se retira con un clic, y el canal tampoco puede volver a publicarlo.
  await page.goto("/admin/favoritos?origen=telegram&orden=recientes");
  const row = page.getByRole("listitem").filter({ hasText: "Freidora de aire inventada" });
  await expect(row).toContainText("Visto en un canal");
  await expect(page.getByRole("listitem").filter({ hasText: "Añadido en el panel" })).toHaveCount(0);

  // Al cambiarle la categoría cambia también su ficha, y sin categoría propia sigue llevando a otros productos.
  await row.getByRole("link").click();
  await field("Categoría").selectOption({ label: "Otros" });
  await button("Guardar").first().click();
  await expect(page.getByText("Favorito guardado.")).toBeVisible();
  await page.goto("/favoritos?categoria=otros");
  await page.getByRole("link", { name: "Freidora de aire inventada", exact: true }).click();
  await expect(page.getByRole("article").getByText("Otros", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Más en Favoritos" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.goto("/admin/favoritos?origen=telegram&orden=recientes");
  await row.getByRole("button", { name: /Desactivar/ }).click();
  await expect(row).toContainText("Desactivado");
  expect((await send(14, channel, "Freidora de aire inventada\nhttps://www.amazon.es/dp/B0CANAL001", "channel_post")).status()).toBe(200);
  await page.goto("/favoritos?q=inventada");
  await expect(page.getByRole("link", { name: "Freidora de aire inventada", exact: true })).toHaveCount(0);
  // El enlace que dio el bot sigue en Telegram: la página lo explica.
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Este producto no está en Chollista" })).toBeVisible();
  // Que terminen las precargas del menú: si no, se cruzan con el cambio de la prueba siguiente.
  await page.waitForLoadState("networkidle");
});

test("el bot avisa en privado de sus averías solo cuando se le pide, y una vez", async () => {
  const group = { id: -500600, type: "supergroup", title: "Grupo de prueba" };
  const url = "https://www.amazon.raro.es/lo-que-sea";
  const unknown = async (id: number) => expect((await telegram({ update_id: 900 + id, message: { message_id: id, chat: group, date: Math.floor(Date.now() / 1000), text: url, entities: [{ type: "url", offset: 0, length: url.length }], from: { id: 5, is_bot: false } } })).status()).toBe(200);
  const alerts = () => sentTo(1).filter((t) => t.includes("El bot de Chollista tiene"));
  for (const id of [901, 902, 903]) await unknown(id);

  await page.goto("/admin/fuentes");
  await expect(page.getByText("Desactivados", { exact: true })).toBeVisible();
  await button("Enviar uno de prueba").click();
  await expect(page.getByText("Enviado a una persona.")).toBeVisible();
  expect(sentTo(1).at(-1)).toContain("Así te avisaré");
  expect(sentTo(2), "a otros bots no").toEqual([]);
  expect(alerts()).toEqual([]);

  await button("Activar avisos").click();
  await expect(page.getByText("Activados", { exact: true })).toBeVisible();
  await unknown(904);
  await expect.poll(() => alerts().length).toBe(1);
  expect(alerts()[0]).toMatch(/No ha reconocido 4 enlaces/);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/avisos.png`, fullPage: true });

  await page.goto("/admin/automatizaciones");
  await expect(page.getByText("Enlace no reconocido: www.amazon.raro.es").first()).toBeVisible();
  await page.goto("/admin/fuentes");
  await button("Desactivar avisos").click();
  await expect(page.getByText("Desactivados", { exact: true })).toBeVisible();
  await unknown(905);
  expect((await page.request.get("/api/telegram/revision")).status()).toBe(204);
  await page.waitForTimeout(1500);
  expect(alerts()).toHaveLength(1);
});

test("si la creadora marca el mensaje como agotado, el chollo deja de verse y la cola lo señala", async () => {
  const { channel_post } = message(3, "AGOTADO Báscula de prueba", `https://www.amazon.es/dp/${ASIN}`);
  const edit = { update_id: 200, edited_channel_post: { ...channel_post, edit_date: channel_post.date + 60 } };
  expect((await telegram(edit)).status()).toBe(200);
  await page.goto("/chollos");
  await expect(page.getByRole("heading", { level: 1, name: "Chollos" })).toBeVisible();
  await expect(page.getByText("Chollo de la báscula")).toHaveCount(0);

  await expect(async () => {
    await page.goto("/admin/revision");
    await expect(page.getByText("Parece agotado")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await link(/AGOTADO/).click();
  await expect(page.getByText("Parece que la oferta se ha acabado")).toBeVisible();
  // La creadora se ha equivocado: se vuelve a publicar.
  await field("Producto").selectOption({ label: `Báscula inventada (${ASIN})` });
  await button("Aprobar y publicar").click();
  await expect(page.getByText("Aprobado", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.goto("/chollos");
  await expect(page.locator("article").filter({ hasText: "Chollo de la báscula" })).toBeVisible();
});

// El enlace no existe: al analizarlo no se averigua nada, haya o no conexión.
test("con un enlace acortado se puede averiguar el producto y se usa al elegirlo", async () => {
  expect((await telegram(message(4, "Otra oferta", "https://amzn.to/inventado"))).status()).toBe(200);
  await expect(async () => {
    await page.goto("/admin/revision");
    await expect(link(/Otra oferta/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await link(/Otra oferta/).click();
  await expect(button("Averiguar a qué producto llevan")).toBeVisible();
  // No se pulsa, porque saldría a internet: se abre la dirección a la que vuelve.
  await page.goto(`${new URL(page.url()).pathname}?asin=${ASIN},no-es-un-asin`);
  await expect(page.getByText(`Los enlaces acortados llevan a: ${ASIN}`)).toBeVisible();
  await expect(field("Producto").locator("optgroup").first()).toHaveAttribute("label", "Enlazados en el mensaje");
  await link(/Crea su ficha/).click();
  await expect(field(/ASIN o dirección/)).toHaveValue(ASIN);
});

test("un mensaje que no es una oferta se rechaza desde la lista", async () => {
  const { channel_post } = message(5, "Buenos días", "");
  // El carácter nulo no se puede guardar: antes el aviso fallaba y Telegram lo repetía.
  expect((await telegram({ update_id: 105, channel_post: { ...channel_post, text: "Buenos\u0000 días a todos", entities: [] } })).status()).toBe(200);
  const row = page.getByRole("listitem").filter({ hasText: "Buenos días a todos", visible: true });
  await expect(async () => {
    await page.goto("/admin/revision");
    await expect(row).toContainText("No tiene enlace", { timeout: 1000 });
  }).toPass();
  await row.getByRole("button", { name: "Rechazar" }).click();
  await row.getByRole("button", { name: "Sí, continuar" }).click();
  await expect(row).toHaveCount(0);
  await expect(link(/Otra oferta/)).toBeVisible();
  await page.goto("/admin/revision?estado=ignored");
  await expect(row).toContainText("Rechazado");
  await expect(row.getByRole("button")).toHaveCount(0);
});

test("al crear un chollo se puede partir de un mensaje pegado", async () => {
  await page.goto("/admin/chollos/nuevo");
  await field("Mensaje o enlace").fill("Hola");
  await button("Buscar el producto").click();
  await expect(page.getByText("No se ha reconocido el producto").filter({ visible: true })).toBeVisible();

  await field("Mensaje o enlace").fill(`¡Báscula rebajada solo hoy! amazon.es/dp/${ASIN}?tag=otra-21`);
  await button("Buscar el producto").click();
  await expect(field("Producto").locator("option:checked")).toHaveText(`Báscula inventada (${ASIN})`);
  await expect(page.getByText("Ya hay un chollo publicado de este producto")).toBeVisible();
  await button(/Según el mensaje/).click();
  await expect(field("Termina")).toHaveValue(/T23:59$/);

  await field("Mensaje o enlace").fill("https://www.amazon.es/dp/B0PRUEBA02");
  await button("Buscar el producto").click();
  await expect(field(/ASIN o dirección/)).toHaveValue("B0PRUEBA02");
});

test("con muchos enlaces pegados se obtienen los propios y se publican los elegidos", async () => {
  const dp = (path: string) => `https://www.amazon.es/${path}`;
  await page.goto("/admin/preparar");
  await field("Enlaces de Amazon").fill("Nada que ver");
  await button("Preparar enlaces").click();
  await expect(page.getByText("No hay ningún enlace de Amazon en el texto.")).toBeVisible();

  await field("Enlaces de Amazon").fill([dp("Tostadora-Inventada-Doble/dp/B0PEGAR001/ref=x?tag=otra-21"), dp("dp/B0PEGAR001"), dp("dp/B0PEGAR002?tag=otra-21"), dp(`dp/${ASIN}`), dp("gp/goldbox?tag=otra-21")].join("\n"));
  // Lo pegado sigue ahí si el móvil recarga la pestaña.
  await page.reload();
  await expect(field("Enlaces de Amazon")).toHaveValue(/B0PEGAR002/);
  await button("Preparar enlaces").click();
  await expect(page.getByRole("heading", { name: "3 productos" })).toBeVisible();
  await expect(page.getByRole("main").getByText(dp("dp/B0PEGAR001?tag="), { exact: false })).toHaveCount(1);
  await expect(page.locator("section").filter({ has: page.getByRole("heading", { name: "Enlaces que no valen" }) })).toContainText("goldbox");
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/preparar.png`, fullPage: true });

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await button("Copiar todos los enlaces").click();
  await expect(page.getByText("3 enlaces copiados.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.split("\n").map((l) => new URL(l).pathname)).toEqual(["/dp/B0PEGAR001", "/dp/B0PEGAR002", `/dp/${ASIN}`]);
  expect(copied).not.toContain("otra-21");

  // Sin nombre no se publica nada; con él, los dos.
  const second = page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: "B0PEGAR002" });
  await second.getByRole("checkbox").check();
  await button("Publicar en Favoritos").click();
  await expect(second.getByText("Solo el nombre: al menos dos palabras", { exact: false })).toBeVisible();
  await second.getByLabel("Nombre").fill("Cuchillo inventado de cocina");
  await button("Publicar en Favoritos").click();
  // El producto que ya estaba en el catálogo por su chollo también se publica.
  await expect(page.getByText("3 productos publicados en Favoritos.")).toBeVisible();
  await expect(button("Publicar en Favoritos")).toHaveCount(0);

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: 800 });
  // Lo que se pega con el botón o se arrastra se añade al final, cada cosa en su línea.
  await button("Vaciar").click();
  await button("Pegar").click();
  await expect(field("Enlaces de Amazon")).toHaveValue(`${copied}\n`);
  const data = await page.evaluateHandle((url) => {
    const transfer = new DataTransfer();
    transfer.setData("text/uri-list", url);
    return transfer;
  }, dp("Tostadora-Inventada-Doble/dp/B0PEGAR001"));
  await field("Enlaces de Amazon").dispatchEvent("drop", { dataTransfer: data });
  await expect(field("Enlaces de Amazon")).toHaveValue(`${copied}\n${dp("Tostadora-Inventada-Doble/dp/B0PEGAR001")}\n`);
  await button("Preparar enlaces").click();
  await expect(page.getByText("Ya está en Favoritos")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/preparar-movil.png`, fullPage: true });
  await page.setViewportSize(size);

  await page.waitForLoadState("networkidle");
  await page.goto("/favoritos?q=inventada");
  await expect(page.getByRole("link", { name: "Tostadora Inventada Doble", exact: true })).toBeVisible();
});

test("si se corta la conexión al guardar, no se pierde lo escrito", async () => {
  await page.goto("/admin/chollos/nuevo");
  await field("Producto").selectOption({ label: `Báscula inventada (${ASIN})` });
  await field("Titular").fill("Chollo sin conexión");
  await field("Categoría").selectOption({ index: 1 });
  await page.context().setOffline(true);
  await button("Crear en pausa").click();
  await expect(page.getByText("No ha llegado la respuesta").filter({ visible: true })).toBeVisible();
  await page.context().setOffline(false);
  await expect(field("Titular")).toHaveValue("Chollo sin conexión");
  // Al recuperarla, el mismo formulario se envía y lleva a la ficha del chollo.
  await button("Crear en pausa").click();
  await expect(page.getByRole("heading", { level: 1, name: "Chollo sin conexión" })).toBeVisible();
});

test("una palabra muy larga no ensancha la página en el móvil", async () => {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/admin/chollos/nuevo");
  await field("Producto").selectOption({ label: `Báscula inventada (${ASIN})` });
  await field("Titular").fill("Larguísima".repeat(12));
  await field("Resumen").fill("Interminable".repeat(20));
  await field("Categoría").selectOption({ index: 1 });
  await button("Crear en pausa").click();
  await expect(page.getByRole("heading", { level: 1, name: /Larguísima/ })).toBeVisible();
  for (const path of [new URL(page.url()).pathname, "/admin/chollos"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(/Larguísima/).filter({ visible: true }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
  await page.setViewportSize(size);
});

test("al retirar el chollo desaparece de la web", async () => {
  await page.goto("/admin/chollos");
  await link("Chollo de la báscula").click();
  await expect(page.getByLabel("Con enlace a la ficha en Chollista")).toHaveValue(/Chollo de la báscula[\s\S]*#publicidad/);
  await button("Retirar").click();
  await button("Sí, continuar").click();
  await expect(page.getByText("Retirado", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await page.goto("/chollos");
  await expect(page.getByRole("heading", { level: 1, name: "Chollos" })).toBeVisible();
  await expect(page.getByText("Chollo de la báscula")).toHaveCount(0);
});

test("las pantallas del panel cumplen las normas de accesibilidad que se pueden comprobar solas", async () => {
  test.setTimeout(120_000);
  const lists = ["productos", "favoritos", "chollos", "revision?estado=todos"];
  const details: string[] = [];
  for (const list of lists) {
    await page.goto(`/admin/${list}`);
    details.push((await page.getByRole("main").getByRole("listitem").getByRole("link").first().getAttribute("href"))!);
  }
  const others = ["", "/preparar", "/productos/nuevo", "/chollos/nuevo", "/categorias", "/fuentes", "/enlaces", "/automatizaciones", "/auditoria", "/accesos", "/configuracion"];
  for (const path of [...others.map((p) => `/admin${p}`), ...lists.map((l) => `/admin/${l}`), ...details]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`), path).toEqual([]);
  }
});

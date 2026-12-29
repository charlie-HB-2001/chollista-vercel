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
let totpSecret = "";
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
  totpSecret = secret;
  await field("Código de 6 cifras").fill(totp(secret));
  await button("Continuar").click();
  // Vuelve a la página que se había pedido antes de entrar.
  await expect(page.getByRole("heading", { level: 1, name: "Productos" })).toBeVisible();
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

  // Dos productos en un mismo mensaje del canal: se publican los dos, cada uno con su nombre.
  const listed = ["https://www.amazon.es/dp/B0CANAL002", "https://www.amazon.es/dp/B0CANAL003"];
  const post = `Tetera inventada de cristal\n${listed[0]}\nTostadora inventada de acero\n${listed[1]}`;
  expect((await telegram({ update_id: 540, channel_post: { message_id: 40, chat: channel, date: Math.floor(Date.now() / 1000), text: post, entities: listed.map((u) => ({ type: "url", offset: post.indexOf(u), length: u.length })) } })).status()).toBe(200);
  // Las fichas se abren cuando el bot las enseña, como haría quien lee el canal.
  await expect.poll(() => sentTo(channel.id).at(-1)).toMatch(/^Añadidos a Chollista:\n• Tetera inventada de cristal\n[\s\S]*• Tostadora inventada de acero\n/);
  for (const [name, slug] of [["Tetera inventada de cristal", "tetera-inventada-de-cristal-b0canal002"], ["Tostadora inventada de acero", "tostadora-inventada-de-acero-b0canal003"]]) {
    await page.goto(`/producto/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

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

  expect(sentTo(group.id).at(-1)).toMatch(/Añadidos a Chollista:\n• Manta de sofa inventada\n[\s\S]*• Cafetera de viaje inventada\n/);

  // Las consultas leen lo mismo que la web, también lo que se acaba de añadir. En privado no hace falta autorizar nada.
  const say = async (id: number, chat: object, text: string) => expect((await telegram({ update_id: 540 + id, message: { message_id: 40 + id, chat, from: { id: 1, is_bot: false }, date: 1, text } })).status()).toBe(200);
  const direct = { id: 77, type: "private" };
  await say(1, group, "/ultimos@Chollista_Bot");
  expect(sentTo(group.id).at(-1)).toMatch(/Lo último en Chollista:\n• (Manta de sofa|Cafetera de viaje) inventada/);
  await say(2, direct, "cafetera de viaje inventada");
  expect(sentTo(direct.id)).toEqual([expect.stringContaining("/producto/cafetera-de-viaje-inventada-b0grupo003")]);
  // Un enlace en privado se añade si quien lo envía está en el grupo. La persona 78 no está.
  const teapot = "https://www.amazon.es/Tetera-de-viaje-inventada/dp/B0GRUPO009";
  const share = async (id: number, person: number) => expect((await telegram({ update_id: 550 + id, message: { message_id: 50 + id, chat: { id: person, type: "private" }, from: { id: person, is_bot: false }, date: 1, text: teapot, entities: [{ type: "url", offset: 0, length: teapot.length }] } })).status()).toBe(200);
  await share(1, 78);
  expect(sentTo(78).at(-1)).toMatch(/todavía no está/);
  await share(2, direct.id);
  expect(sentTo(direct.id).at(-1)).toMatch(/^Añadido a Chollista: Tetera de viaje inventada/);
  await say(5, group, "/chollos");
  expect(sentTo(group.id).at(-1)).toMatch(/^(Chollos activos:|Ahora mismo no hay ningún chollo activo)/);
  const answers = sentTo(group.id).length;
  await say(3, group, "/ultimos@OtroBot");
  await say(4, { ...group, id: -500601 }, "/ultimos");
  expect(sentTo(group.id)).toHaveLength(answers);
  expect(sentTo(-500601)).toEqual([]);

  // Un administrador corrige y quita contestando al mensaje del bot; otra persona no puede.
  const last = () => sentTo(group.id).at(-1)!;
  const order = async (id: number, from: number, text: string, answered: string) =>
    expect((await telegram({ update_id: 560 + id, message: { message_id: 60 + id, chat: group, from: { id: from, is_bot: false }, date: 1, text, reply_to_message: { from: { id: 123456789, is_bot: true }, text: answered } } })).status()).toBe(200);
  const list = sentTo(group.id).find((t) => t.startsWith("Añadidos a Chollista:"))!;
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
  // Lo que ha llegado y lo que se ha contestado queda anotado, sin copiar el mensaje.
  for (const note of ["Aviso de prueba enviado en privado a una persona", "Ha llegado al grupo: un enlace", "Contestado en Telegram: No reconozco ese enlace.", "Contestado en privado: Para «…» tenemos", "Ha llegado al grupo: la orden /quitar"]) await expect(page.getByText(note).first()).toBeVisible();
  await expect(page.getByText("Enlace no reconocido: www.amazon.raro.es").first()).toBeVisible();
  await page.goto("/admin/fuentes");
  await button("Desactivar avisos").click();
  await expect(page.getByText("Desactivados", { exact: true })).toBeVisible();
  await unknown(905);
  expect((await page.request.get("/api/telegram/revision")).status()).toBe(204);
  await page.waitForTimeout(1500);
  expect(alerts()).toHaveLength(1);
});

test("el resumen diario del grupo viene apagado, se enseña por privado y se enciende y apaga con un botón", async () => {
  await page.goto("/admin/fuentes");
  const row = page.getByRole("listitem", { name: "Resumen de Grupo de prueba" });
  await expect(row.getByText("Resumen desactivado")).toBeVisible();
  const inGroup = sentTo(-500600).length;
  await row.getByRole("button", { name: "Enviar un ejemplo por privado" }).click();
  await expect(page.getByText("Ejemplo enviado por privado.")).toBeVisible();
  expect(sentTo(1).at(-1)).toMatch(/^Así quedaría el resumen diario en el grupo:\n\n#publicidad\n\nLo nuevo en Chollista:\n• /);
  expect(sentTo(1).at(-1)).not.toContain("€");
  await row.getByRole("button", { name: "Activar resumen" }).click();
  await expect(row.getByText("Resumen activado")).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/resumen.png`, fullPage: true });
  await row.getByRole("button", { name: "Desactivar resumen" }).click();
  await expect(row.getByText("Resumen desactivado")).toBeVisible();
  expect(sentTo(-500600)).toHaveLength(inGroup);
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

test("se corrigen varios productos a la vez y solo se guarda lo que ha cambiado", async () => {
  await page.goto("/admin/productos?q=inventad");
  await link("Editar varios").click();
  await expect(page.getByRole("heading", { level: 1, name: "Editar varios productos" })).toBeVisible();
  const row = (name: string) => page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: name, visible: true });
  const toaster = row("Tostadora Inventada Doble");
  const knife = row("Cuchillo inventado de cocina");
  await expect(button("Guardar")).toBeDisabled();

  // Si un campo no vale, no se guarda ninguno y se conserva lo escrito.
  await toaster.getByLabel(/^Nombre/).fill("");
  await knife.getByLabel(/^Marca de/).fill("Marca inventada");
  await button("Guardar 2 productos").click();
  await expect(toaster.getByText("Es obligatorio")).toBeVisible();
  await expect(page.getByText("No se ha guardado nada: revisa el producto marcado.")).toBeVisible();
  await expect(knife.getByLabel(/^Marca de/)).toHaveValue("Marca inventada");

  await toaster.getByLabel(/^Nombre/).fill("Tostadora inventada corregida");
  await button("Guardar 2 productos").click();
  await expect(page.getByText("2 productos guardados.")).toBeVisible();
  await expect(button("Guardar")).toBeDisabled();

  // A los marcados se les pone la misma categoría, que cambia también en su Favorito.
  const renamed = row("Tostadora inventada corregida");
  await renamed.getByRole("checkbox").check();
  await knife.getByRole("checkbox").check();
  await field("Categoría para los marcados").selectOption({ label: "Belleza" });
  await button("Aplicar a los marcados").click();
  await button("Guardar 2 productos").click();
  await expect(page.getByText("2 productos guardados.")).toBeVisible();
  await page.goto("/favoritos?categoria=belleza");
  await expect(page.getByRole("link", { name: "Tostadora inventada corregida", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cuchillo inventado de cocina", exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Si otra persona lo cambia mientras tanto, no se pisa su cambio; el resto sí se guarda.
  await page.goto("/admin/productos/varios?q=inventad");
  const other = await page.context().newPage();
  await other.goto("/admin/productos/varios?q=cuchillo+inventado");
  await other.getByLabel(/^Marca de/).fill("Otra marca");
  await other.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(other.getByText("1 producto guardado.")).toBeVisible();
  await other.close();
  await knife.getByLabel(/^Marca de/).fill("Marca pisada");
  await renamed.getByRole("checkbox").check();
  await field("Categoría para los marcados").selectOption({ label: "La que sugiere el nombre" });
  await button("Aplicar a los marcados").click();
  await button("Guardar 2 productos").click();
  await expect(page.getByText("1 producto guardado. 1 con problemas: están marcados.")).toBeVisible();
  await expect(knife.getByText("Ha cambiado desde que abriste esta página")).toBeVisible();
  await expect(renamed.getByLabel(/^Categoría/).locator("option:checked")).toHaveText("Cocina");
  // Al descartar se ve lo que puso la otra persona, y ya se puede cambiar.
  await knife.getByRole("button", { name: /^Descartar cambios/ }).click();
  await expect(knife.getByLabel(/^Marca de/)).toHaveValue("Otra marca");
  await knife.getByLabel(/^Marca de/).fill("Marca final");
  await button("Guardar").click();
  await expect(page.getByText("1 producto guardado.", { exact: true })).toBeVisible();
  await knife.getByLabel(/^Marca de/).fill("Sin guardar");

  // Salir con cambios pendientes pregunta antes.
  let asked = 0;
  page.once("dialog", (dialog) => { asked++; void dialog.dismiss(); });
  await link("Resumen").click();
  await expect(page.getByRole("heading", { level: 1, name: "Editar varios productos" })).toBeVisible();
  expect(asked).toBe(1);
  await knife.getByRole("button", { name: /Descartar cambios/ }).click();
  await expect(knife.getByLabel(/^Marca de/)).toHaveValue("Marca final");

  const size = page.viewportSize()!;
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/varios.png` });
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/varios-movil.png` });
  await page.setViewportSize(size);
});

test("las fichas incompletas llevan a corregirlas y los repetidos se archivan o se dan por distintos", async () => {
  // Dos parejas con el mismo nombre y distinto ASIN.
  await page.goto("/admin/preparar");
  await field("Enlaces de Amazon").fill(["Lampara-Repetida-Salon/dp/B0REPE0001", "Lampara-Repetida-Salon/dp/B0REPE0002", "Alfombra-Parecida-Pasillo/dp/B0REPE0003", "Alfombra-Parecida-Pasillo/dp/B0REPE0004"].map((p) => `https://www.amazon.es/${p}`).join("\n"));
  await button("Preparar enlaces").click();
  await expect(page.getByText("de esta misma lista", { exact: false })).toHaveCount(4);
  await button("Publicar en Favoritos").click();
  await expect(page.getByText("4 productos publicados en Favoritos.")).toBeVisible();

  // Lo que ya está en el catálogo con otro ASIN se avisa antes de publicarlo.
  await button("Vaciar").click();
  await field("Enlaces de Amazon").fill("https://www.amazon.es/Lampara-Repetida-Salon/dp/B0REPE0005");
  await button("Preparar enlaces").click();
  await expect(page.getByText("que ya está en el catálogo", { exact: false })).toBeVisible();
  await expect(link(/^Lampara Repetida Salon/)).toHaveAttribute("href", /\/admin\/productos\//);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/parecido.png`, fullPage: true });

  await link("Completar fichas").click();
  await expect(page.getByRole("heading", { level: 1, name: "Completar fichas" })).toBeVisible();
  const pair = (name: string) => page.getByRole("list", { name: "Posibles duplicados" }).getByRole("listitem").filter({ hasText: name, visible: true });
  await expect(pair("Lampara Repetida Salon")).toHaveCount(1);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/completar.png`, fullPage: true });
  await pair("Alfombra Parecida Pasillo").getByRole("button", { name: /Son distintos/ }).click();
  await expect(pair("Alfombra Parecida Pasillo")).toHaveCount(0);
  await pair("Lampara Repetida Salon").getByRole("button", { name: /B0REPE0002/ }).click();
  await expect(pair("Lampara Repetida Salon")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Completar fichas" })).toBeVisible();
  await expect(pair("Alfombra Parecida Pasillo")).toHaveCount(0);

  // Los que siguen con la descripción automática se corrigen a la vez y salen de la lista.
  await link("Descripción automática").click();
  const row = page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: "Lampara Repetida Salon", visible: true });
  await expect(row).toHaveCount(1);
  await row.locator("summary").click();
  await row.getByLabel(/^Descripción de/).fill("Una lámpara inventada para las pruebas.");
  await button("Guardar").click();
  await expect(row).toHaveCount(0);
  await expect(page.getByText("1 producto guardado.")).toBeVisible();
  await page.goto("/favoritos?q=lampara+repetida");
  await expect(page.getByRole("link", { name: "Lampara Repetida Salon", exact: true })).toHaveCount(1);
  await page.waitForLoadState("networkidle");
});

test("el resumen enseña lo que ha entrado hoy y deja retirarlo o corregirlo", async () => {
  await page.goto("/admin");
  const fresh = page.getByRole("list", { name: "Productos nuevos" }).filter({ visible: true });
  // La lámpara archivada y las dos alfombras son lo último que ha entrado.
  const rug = fresh.getByRole("listitem").filter({ hasText: "Alfombra Parecida Pasillo" }).first();
  await expect(rug).toContainText("Añadido en el panel");
  await expect(rug).toContainText("Falta: descripción");
  await expect(page.getByText(/^\d+ productos: .*del grupo/).filter({ visible: true })).toBeVisible();
  await rug.getByRole("button", { name: /Desactivar/ }).click();
  await expect(fresh.getByRole("listitem").filter({ hasText: "Alfombra Parecida Pasillo" }).filter({ hasText: "Desactivado" })).toHaveCount(1);

  await link("Ayer").click();
  await expect(page.getByText("Ayer no entró ningún producto.")).toBeVisible();
  await link("Últimos 7 días").click();
  await link("Corregirlos a la vez").click();
  await expect(page.locator('select[name="alta"]').filter({ visible: true })).toHaveValue("semana");
});

test("el buscador de la barra encuentra productos y chollos, y un enlace pegado abre su producto", async () => {
  const search = field("Buscar en el panel");
  await page.goto("/admin/chollos");
  await search.fill("bascula");
  await search.press("Enter");
  await expect(page.getByRole("list", { name: "Productos encontrados" }).getByRole("link", { name: "Báscula inventada" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Chollos encontrados" }).getByRole("link", { name: "Chollo de la báscula" })).toBeVisible();

  await search.fill(`https://www.amazon.es/Bascula-Inventada/dp/${ASIN}/ref=sr_1_1?tag=otra-21`);
  await search.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Báscula inventada" })).toBeVisible();

  // Un producto nuevo pasa a «Preparar enlaces» sin volver a pegarlo.
  await search.fill("https://www.amazon.es/Paraguas-Inventado-Plegable/dp/B0BUSCAR01");
  await search.press("Enter");
  await expect(page.getByText("El producto B0BUSCAR01 no está en el catálogo.")).toBeVisible();
  await link("Prepararlo para publicar").click();
  await expect(field("Enlaces de Amazon")).toHaveValue(/Paraguas-Inventado-Plegable\/dp\/B0BUSCAR01\n$/);

  // En el móvil el buscador es un botón y los filtros se abren aparte.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: 800 });
  await link("Buscar en el panel").click();
  await expect(page.getByRole("heading", { level: 1, name: "Buscar" })).toBeVisible();
  await page.goto("/admin/productos?estado=active");
  const category = page.locator('select[name="categoria"]').last();
  await expect(category).toBeHidden();
  await button("Filtros (1)").click();
  await category.selectOption({ label: "Belleza" });
  await button("Filtrar").click();
  await expect(page).toHaveURL(/estado=active.*categoria=belleza/);
  await page.setViewportSize(size);
});

test("lo que se comparte desde el móvil llega preparado, también si hay que entrar antes", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const phone = await context.newPage();
  await phone.route((url) => url.hostname !== "localhost", (route) => route.abort());
  // Android manda el nombre y el enlace juntos, en el texto.
  const shared = new URLSearchParams({ titulo: "Amazon", texto: "Mira este producto: Paraguas inventado plegable azul https://www.amazon.es/dp/B0COMPAR01?ref=cm_sw" });
  await phone.goto(`/admin/preparar?${shared}`);
  await expect(phone).toHaveURL(/\/admin\/entrar$/);
  await expect(phone.locator('link[rel="manifest"]')).toHaveAttribute("href", "/panel.webmanifest");
  expect((await phone.request.get("/panel.webmanifest")).headers()["content-type"]).toContain("json");
  await phone.getByLabel("Correo").fill(process.env.PANEL_EMAIL!);
  await phone.getByLabel("Contraseña").fill(process.env.PANEL_PASSWORD!);
  await phone.getByRole("button", { name: "Entrar" }).click();
  await phone.getByLabel("Código de 6 cifras").fill(totp(totpSecret));
  await phone.getByRole("button", { name: "Continuar" }).click();

  await expect(phone.getByRole("heading", { name: "1 producto" })).toBeVisible();
  await expect(phone.getByRole("list", { name: "Productos" })).toContainText("/dp/B0COMPAR01?tag=");
  await expect(phone.getByLabel("Nombre")).toHaveValue("Paraguas inventado plegable azul");
  await expect(phone.getByRole("heading", { name: "1 producto" })).toBeInViewport();
  await expect(phone).toHaveURL(/\/admin\/preparar$/);
  if (process.env.CAPTURAS) await phone.screenshot({ path: `${process.env.CAPTURAS}/compartir.png`, fullPage: true });
  // Un segundo producto se suma al primero, y al recargar no se repite nada.
  await phone.goto("/admin/preparar?texto=https%3A%2F%2Fwww.amazon.es%2Fdp%2FB0COMPAR02");
  await expect(phone.getByRole("heading", { name: "2 productos" })).toBeVisible();
  const before = await phone.getByLabel("Enlaces de Amazon").inputValue();
  await phone.reload();
  await expect(phone.getByLabel("Enlaces de Amazon")).toHaveValue(before);
  // La vuelta solo se hace una vez.
  await phone.goto("/admin");
  await expect(phone.getByRole("heading", { level: 1, name: "Resumen" })).toBeVisible();
  await context.close();
});

test("el propietario deshace varios cambios a la vez, sin pisar lo que se ha cambiado después", async () => {
  await page.goto("/admin/productos/varios?q=inventad");
  const row = (name: string) => page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: name, visible: true });
  const toaster = row("Tostadora inventada corregida");
  const knife = row("Cuchillo inventado de cocina");
  for (const product of [toaster, knife]) await product.getByRole("checkbox").check();
  await field("Categoría para los marcados").selectOption({ label: "Tecnología" });
  await button("Aplicar a los marcados").click();
  await button("Guardar 2 productos").click();
  await expect(page.getByText("2 productos guardados.")).toBeVisible();
  // La marca se cambia dos veces: deshacer solo la primera pisaría la segunda.
  for (const brand of ["Marca uno", "Marca dos"]) {
    await toaster.getByLabel(/^Marca de/).fill(brand);
    await button("Guardar").click();
    await expect(page.getByText("1 producto guardado.")).toBeVisible();
    await expect(button("Guardar")).toBeDisabled();
  }

  await page.goto("/admin/auditoria?tabla=products");
  const entry = (text: string) => page.getByRole("listitem").filter({ hasText: text, visible: true });
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/auditoria.png` });
  // De más reciente a más antiguo: marca dos, marca uno y la categoría de cada uno.
  await entry("Tostadora inventada corregida").nth(1).getByRole("checkbox").check();
  await button("Deshacer el cambio marcado").click();
  await expect(page.getByText("1 no se ha tocado porque se ha vuelto a cambiar después.")).toBeVisible();
  await entry("Tostadora inventada corregida").nth(1).getByRole("checkbox").uncheck();

  await entry("Tostadora inventada corregida").nth(2).getByRole("checkbox").check();
  await entry("Cuchillo inventado de cocina").first().getByRole("checkbox").check();
  await button("Deshacer los 2 cambios marcados").click();
  await expect(page.getByText("2 cambios deshechos.")).toBeVisible();

  await page.goto("/admin/productos/varios?q=inventad");
  await expect(toaster.getByLabel(/^Categoría/).locator("option:checked")).toHaveText("Cocina");
  await expect(knife.getByLabel(/^Categoría/).locator("option:checked")).toHaveText("Belleza");
  await expect(toaster.getByLabel(/^Marca de/)).toHaveValue("Marca dos");
  // El Favorito vuelve con su producto.
  await page.goto("/admin/favoritos?q=cuchillo+inventado");
  await expect(page.getByRole("listitem").filter({ hasText: "Cuchillo inventado de cocina", visible: true })).toContainText("Belleza");
});

test("los Favoritos de una categoría se ordenan con botones y la web los enseña igual", async () => {
  await page.goto("/admin/favoritos?categoria=cocina");
  await link("Ordenar y portada").click();
  const list = page.getByRole("list", { name: "Favoritos de la categoría" }).filter({ visible: true });
  const toaster = list.getByRole("listitem").filter({ hasText: "Tostadora inventada corregida" });
  await expect(list.getByRole("listitem").first()).not.toContainText("Tostadora");
  await toaster.getByRole("button", { name: /Poner al principio/ }).click();
  await expect(list.getByRole("listitem").first()).toContainText("Tostadora");
  await toaster.getByRole("button", { name: /Bajar/ }).press("Enter");
  await expect(page.getByText(/^Tostadora inventada corregida: posición 2 de/)).toBeAttached();
  await toaster.getByRole("button", { name: /Subir/ }).click();
  await toaster.getByRole("checkbox").check();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/ordenar.png` });
  await button("Guardar el orden").click();
  await expect(page.getByText("Orden guardado.")).toBeVisible();
  await expect(button("Guardar el orden")).toHaveCount(0);
  // Una segunda vez sin recargar: las versiones son las nuevas.
  await toaster.getByRole("checkbox").uncheck();
  await button("Guardar el orden").click();
  await expect(button("Guardar el orden")).toHaveCount(0);

  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/ordenar-movil.png` });
  await page.setViewportSize(size);
  await page.goto("/categoria/cocina");
  await expect(page.getByRole("article").first()).toContainText("Tostadora inventada corregida");
  await page.waitForLoadState("networkidle");
});

test("el producto se elige escribiendo parte del nombre", async () => {
  await page.goto("/admin/chollos/nuevo");
  const search = page.getByLabel("Buscar en la lista: Producto");
  await search.fill("anker");
  await expect(page.getByText(/^\d+ coinciden\.$/)).toBeVisible();
  await expect(field("Producto").locator("option", { hasText: "Báscula" })).toHaveCount(0);
  // Sin tildes, y al quedar solo uno se elige solo. Intro no envía el formulario.
  await search.fill("bascula inventada");
  await expect(field("Producto").locator("option:checked")).toHaveText(`Báscula inventada (${ASIN})`);
  await search.press("Enter");
  await search.fill("no existe nada así");
  await expect(page.getByText("Ninguno coincide.")).toBeVisible();
  await expect(field("Producto").locator("option:checked")).toHaveText(`Báscula inventada (${ASIN})`);
  await expect(page).toHaveURL(/chollos\/nuevo$/);
});

test("la marca y la categoría que dice el nombre se proponen y se guardan juntas", async () => {
  await page.goto("/admin/preparar");
  await button("Vaciar").click();
  await field("Enlaces de Amazon").fill("https://www.amazon.es/Cecotec-Freidora-Propuesta/dp/B0MARCA001");
  await button("Preparar enlaces").click();
  await expect(field("Marca")).toHaveValue("Cecotec");
  await field("Marca").fill("");
  await field("Categoría").selectOption({ label: "Otros" });
  await button("Publicar en Favoritos").click();
  await expect(page.getByText("1 producto publicado en Favoritos.")).toBeVisible();

  await page.goto("/admin/productos/varios?q=propuesta");
  const row = page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: "Cecotec Freidora Propuesta", visible: true });
  await button("Poner la marca Cecotec").click();
  await button("Pasar 1 de «Otros» a Cocina").click();
  await expect(row.getByLabel(/^Marca de/)).toHaveValue("Cecotec");
  await expect(page.getByText("Propuestas a partir del nombre", { exact: false })).toHaveCount(0);
  await button("Guardar").click();
  await expect(page.getByText("1 producto guardado.")).toBeVisible();
  await page.goto("/favoritos?q=cecotec+propuesta&categoria=cocina");
  await expect(page.getByRole("link", { name: "Cecotec Freidora Propuesta", exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
});

test("lo recién publicado se completa y se manda sin volver a buscarlo", async () => {
  await page.goto("/admin/preparar");
  await button("Vaciar").click();
  await field("Enlaces de Amazon").fill("https://www.amazon.es/Tefal-Sarten-Tanda/dp/B0TANDA001\nhttps://www.amazon.es/Cazo-Tanda-Acero/dp/B0TANDA002");
  await button("Preparar enlaces").click();
  const item = (asin: string) => page.getByRole("list", { name: "Productos" }).getByRole("listitem").filter({ hasText: asin });
  await expect(item("B0TANDA001").getByLabel("Marca")).toHaveValue("Tefal");
  await expect(item("B0TANDA002").getByLabel("Marca")).toHaveValue("");
  // Una marca que no vale no publica nada.
  await item("B0TANDA002").getByLabel("Marca").fill("https://example.com");
  await button("Publicar en Favoritos").click();
  await expect(item("B0TANDA002").getByText("No puede llevar enlaces")).toBeVisible();
  await item("B0TANDA002").getByLabel("Marca").fill("Inventada");
  await button("Publicar en Favoritos").click();
  await expect(page.getByText("2 productos publicados en Favoritos.")).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/tanda.png`, fullPage: true });

  await link("Preparar un mensaje").click();
  await expect(page.getByRole("heading", { name: "2 productos" })).toBeVisible();
  await expect(field("Mensaje")).toHaveValue(/Tefal Sarten Tanda[\s\S]*Cazo Tanda Acero/);
  await page.goBack();
  await button("Preparar enlaces").click();
  await expect(page.getByText("Ya está en Favoritos")).toHaveCount(2);

  await button("Vaciar").click();
  await field("Enlaces de Amazon").fill("https://www.amazon.es/Jarra-Tanda-Cristal/dp/B0TANDA003");
  await button("Preparar enlaces").click();
  await button("Publicar en Favoritos").click();
  await link("Completar su ficha").click();
  await expect(page.getByRole("heading", { level: 1, name: "Editar varios productos" })).toBeVisible();
  const rows = page.getByRole("main").getByRole("list", { name: "Productos" }).getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await rows.getByLabel(/^Marca de/).fill("Inventada");
  await button("Guardar").click();
  await expect(page.getByText("1 producto guardado.")).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/tanda-fichas.png`, fullPage: true });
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

test("las pulsaciones en «Ver en Amazon» se suman por producto y por página", async () => {
  await page.goto("/admin/pulsaciones");
  await expect(page.getByText("Nadie ha pulsado todavía")).toBeVisible();
  await page.goto("/producto/tapo-c200");
  await page.waitForLoadState("networkidle");
  // El enlace no llega a abrirse: contaría como visita de afiliado.
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), true));
  const amazon = page.locator('a[data-producto="tapo-c200"]').filter({ visible: true }).first();
  for (let i = 0; i < 2; i++) {
    const answer = page.waitForResponse("**/api/pulsaciones");
    await amazon.click();
    expect((await answer).status()).toBe(204);
  }
  await expect(async () => {
    await page.goto("/admin/pulsaciones");
    await expect(page.getByRole("list", { name: "Pulsaciones por producto" }).getByRole("listitem")).toHaveText(/Tapo C200.*2 pulsaciones/, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByRole("list", { name: "Pulsaciones por página" }).getByRole("listitem")).toHaveText(/Ficha del propio producto.*2 pulsaciones/);
  await expect(page.getByRole("list", { name: "Pulsaciones por día" }).getByRole("listitem")).toHaveText(/Hoy.*2 pulsaciones.*Tapo C200/);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/pulsaciones.png`, fullPage: true });
  await page.getByRole("navigation", { name: "Periodo" }).getByRole("link", { name: "Hoy" }).click();
  await expect(page.getByText("«Ver en Amazon» hoy.", { exact: false })).toBeVisible();
  await expect(page.getByRole("list", { name: "Pulsaciones por producto" }).getByRole("listitem")).toHaveText(/Tapo C200.*2 pulsaciones/);

  // Está completa: solo se propone cuando le falta algo.
  await page.goto("/admin/completar");
  await expect(page.getByRole("heading", { level: 1, name: "Completar fichas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Empieza por estas" })).toHaveCount(0);
  await page.goto("/admin/productos/varios?q=tapo+c200");
  await page.getByLabel(/^Marca de/).fill("");
  await button("Guardar").click();
  await expect(page.getByText("1 producto guardado.")).toBeVisible();
  await page.goto("/admin/completar");
  await expect(page.getByRole("list", { name: "Incompletas más pulsadas" }).getByRole("listitem")).toHaveText(/Tapo C200.*Falta: marca.*2 pulsaciones/);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/mas-pulsadas.png`, fullPage: true });
  await link("Corregirla").click();
  await page.getByLabel(/^Marca de/).fill("TP-Link Tapo");
  await button("Guardar").click();
  await expect(page.getByText("1 producto guardado.")).toBeVisible();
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

test("el resumen lleva a lo pendiente y la ayuda, a cada pantalla", async () => {
  await page.goto("/admin");
  await page.getByRole("list", { name: "Cuando puedas" }).getByRole("link", { name: /fichas? incompletas?/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Completar fichas" })).toBeVisible();

  await page.goto("/admin/ayuda");
  const paths = await page.locator("main details a").evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")!))]);
  expect(paths.length).toBeGreaterThan(8);
  for (const path of paths) expect((await page.request.get(path)).status(), path).toBe(200);
  await page.getByText("Quitar algo de la web").click();
  await page.locator("#quitar").getByRole("link", { name: "Favoritos" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Favoritos" })).toBeVisible();
});

test("los chollos y Favoritos marcados cambian a la vez, y el que ha cambiado mientras tanto dice por qué no", async () => {
  await page.goto("/admin/chollos?q=bascula");
  const bar = page.getByRole("form", { name: "Cambiar los marcados" });
  await expect(bar).toHaveCount(0);
  await page.getByLabel("Marcar Chollo de la báscula").check();
  await bar.getByLabel("Fecha de fin para los marcados").selectOption({ label: "Mañana a las 23:59" });
  await bar.getByLabel("Estado para los marcados").selectOption({ label: "Pausar" });
  await bar.getByRole("button", { name: "Aplicar a 1" }).click();
  await expect(page.getByText("1 chollo cambiado.")).toBeVisible();
  const row = page.getByRole("list", { name: "Chollos" }).getByRole("listitem").filter({ hasText: "Chollo de la báscula" });
  await expect(row.getByText("En pausa")).toBeVisible();
  await expect(row.getByText(/Termina el .*23:59/)).toBeVisible();
  await expect(page.getByLabel("Marcar Chollo de la báscula")).not.toBeChecked();

  // Se publica en otra pestaña: esta ya no tiene la última versión.
  const other = await page.context().newPage();
  await other.goto("/admin/chollos?q=bascula");
  await other.getByLabel("Marcar Chollo de la báscula").check();
  await other.getByLabel("Estado para los marcados").selectOption({ label: "Publicar" });
  await other.getByRole("button", { name: "Aplicar a 1" }).click();
  await expect(other.getByText("1 chollo cambiado.")).toBeVisible();
  await other.close();
  await page.getByLabel("Marcar Chollo de la báscula").check();
  await bar.getByLabel("Estado para los marcados").selectOption({ label: "Retirar" });
  await bar.getByRole("button", { name: "Aplicar a 1" }).click();
  await expect(page.getByText("1 sin cambiar: el motivo está en su fila.")).toBeVisible();
  await expect(row.getByText("Ha cambiado desde que abriste esta página", { exact: false })).toBeVisible();
  await expect(row.getByText("Publicado", { exact: true })).toBeVisible();
  // Ya se ve la versión actual y se puede repetir. Con el teclado, el foco acaba en la barra.
  await bar.getByRole("button", { name: "Aplicar a 1" }).press("Enter");
  await expect(page.getByText("1 chollo cambiado.")).toBeVisible();
  await expect(bar).toBeFocused();

  // Retirarlo por error se deshace en la auditoría y vuelve a la web.
  await page.goto("/admin/auditoria?tabla=deals");
  await page.locator('input[name="entry"]').first().check();
  await button("Deshacer el cambio marcado").click();
  await expect(page.getByText("1 cambio deshecho.")).toBeVisible();
  await page.goto("/chollos?q=bascula");
  await expect(page.getByText("Chollo de la báscula").first()).toBeVisible();

  await page.goto("/admin/favoritos?q=propuesta");
  await page.getByLabel("Marcar todos").check();
  await bar.getByRole("link", { name: "Preparar mensaje" }).click();
  await expect(field("Mensaje")).toHaveValue(/^Selección de Chollista\n\n• Cecotec Freidora Propuesta\nhttp\S+\/producto\/\S+\n\n[^]*#publicidad$/);
  await expect(page.getByRole("link", { name: "Abrir en WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=Selecci%C3%B3n/);
  await link("Hoy").click();
  await expect(field("Mensaje")).toHaveValue(/^Lo nuevo de hoy en Chollista[^]*Cecotec Freidora Propuesta/);
  await page.goto("/admin/favoritos?q=propuesta");
  await page.getByLabel("Marcar todos").check();
  await bar.getByLabel("Estado para los marcados").selectOption({ label: "Desactivar" });
  await bar.getByRole("button", { name: "Aplicar a 1" }).click();
  await expect(page.getByText("1 Favorito cambiado.")).toBeVisible();
  await page.goto("/favoritos?q=cecotec+propuesta");
  await expect(page.getByRole("link", { name: "Cecotec Freidora Propuesta", exact: true })).toHaveCount(0);
  await page.waitForLoadState("networkidle");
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
  const others = ["", "?dias=ayer", "/buscar", "/buscar?q=inventad", "/preparar", "/productos/nuevo", "/productos/varios", "/completar", "/favoritos/ordenar", "/mensaje?alta=hoy", "/ayuda", "/chollos/nuevo", "/pulsaciones", "/categorias", "/fuentes", "/enlaces", "/automatizaciones", "/auditoria", "/accesos", "/configuracion"];
  for (const path of [...others.map((p) => `/admin${p}`), ...lists.map((l) => `/admin/${l}`), ...details]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`), path).toEqual([]);
  }
});

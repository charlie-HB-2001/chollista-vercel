import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDeals } from "@/lib/repository";
import { botCatalog, type BotProduct } from "@/lib/telegram/catalog";
import { COMMANDS, handleGroupCommand, handlePrivateMessage, knownCommand, type CommandDeps } from "@/lib/telegram/commands";
import { parseTelegramUpdate, type PrivateMessage } from "@/lib/telegram/update";

// Productos inventados. Nada sale a la red.
const item = (n: number, title: string, day: number): BotProduct => ({ productId: `p-${n}`, asin: `B0ORDEN00${n}`, slug: `producto-${n}`, title, searchText: title.toLowerCase(), publishedAt: `2026-12-${day}T10:00:00Z`, dealSince: null });
const ITEMS = [item(1, "Cafetera de goteo", 10), item(2, "Manta de viaje", 24), item(3, "Molinillo para cafe", 12), ...[4, 5, 6, 7, 8, 9].map((n) => item(n, `Taza numero ${n}`, n + 10))];
const TO = { chatId: -5, messageId: 7 };

const deps = (extra: Partial<Pick<CommandDeps, "catalog">> = {}) => ({ catalog: vi.fn(async () => ITEMS), username: vi.fn(async () => "Chollista_Bot"), reply: vi.fn<CommandDeps["reply"]>(async () => {}), ...extra });
const chat = (type: string, text: string, extra: object = {}) => ({ update_id: 1, message: { message_id: 7, chat: { id: type === "private" ? 5 : -5, type }, from: { id: 5, is_bot: false, first_name: "Ana" }, text, ...extra } });
const group = async (command: Parameters<typeof handleGroupCommand>[1], args = "", d = deps()) => {
  await handleGroupCommand(TO, command, args, d);
  expect(d.reply).toHaveBeenCalledOnce();
  return d.reply.mock.calls[0][1];
};
const direct = async (text: string, d = deps(), extra: object = {}) => {
  await handlePrivateMessage(parseTelegramUpdate(chat("private", text, extra)) as PrivateMessage, d);
  expect(d.reply).toHaveBeenCalledOnce();
  return d.reply.mock.calls[0][1];
};
const withLink = (url: string) => ({ entities: [{ type: "url", offset: 0, length: url.length }] });

describe("órdenes del bot", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reconoce las suyas y calla ante las de otros bots", async () => {
    const parsed = async (text: string, extra = {}) => {
      const update = parseTelegramUpdate(chat("group", text, extra));
      return update.kind === "group" ? knownCommand(update.command, deps()) : null;
    };
    expect(await parsed("/buscar cafetera")).toBe("buscar");
    expect(await parsed("/BUSCAR@chollista_bot cafetera")).toBe("buscar");
    for (const [text, name] of [["/últimos", "ultimos"], ["/Últimos@Chollista_Bot", "ultimos"], ["/buscar: cafetera", "buscar"]]) expect(await parsed(text), text).toBe(name);
    for (const text of ["/buscar@OtroBot cafetera", "/ban", "/constructor", "buscar cafetera", "/ buscar", "mira /buscar"]) expect(await parsed(text), text).toBeNull();
    expect(await parsed("/ayuda", { forward_origin: { type: "user" } })).toBeNull();
    expect(COMMANDS.every(({ command, description }) => /^[a-z0-9_]{1,32}$/.test(command) && description.length <= 256)).toBe(true);
  });

  it("busca con las reglas del buscador de la web", async () => {
    expect(await group("buscar", "cafetera")).toMatch(/Para «cafetera» tenemos:\n• Cafetera de goteo\n\S+\/producto\/producto-1/);
    expect(await group("buscar", "cafetra")).toMatch(/Lo más parecido:\n• Cafetera de goteo/);
    expect(await group("buscar", "patinete")).toMatch(/No tenemos nada con «patinete»[\s\S]*envía aquí su enlace/);
    expect(await group("buscar", " ")).toMatch(/Escribe qué buscas/);
    const many = await group("buscar", "taza");
    expect(many.match(/•/g)).toHaveLength(5);
    expect(many).toMatch(/Hay 1 más: \S+\/favoritos\?q=taza/);
  });

  it("enseña lo último añadido, lo más nuevo primero, y no repite el aviso de afiliado", async () => {
    const text = await group("ultimos");
    expect(text.match(/• .+/g)).toEqual(["• Manta de viaje", "• Taza numero 9", "• Taza numero 8", "• Taza numero 7", "• Taza numero 6"]);
    expect(text).not.toContain("afiliado");
  });

  it("enseña los chollos activos, el más nuevo primero y sin precios", async () => {
    const deals = ITEMS.map((i, n) => ({ ...i, dealSince: n < 6 ? `2026-12-${10 + n}T10:00:00Z` : null }));
    const text = await group("chollos", "", deps({ catalog: async () => deals }));
    expect(text.match(/• .+/g)).toEqual(["• Taza numero 6", "• Taza numero 5", "• Taza numero 4", "• Molinillo para cafe", "• Manta de viaje"]);
    expect(text).toMatch(/Hay 1 más: \S+\/chollos\n/);
    expect(text).not.toContain("afiliado");
    expect(text).not.toContain("€");
    expect(await group("chollos")).toMatch(/no hay ningún chollo activo/);
  });

  it("si no puede leer el catálogo lo dice, sin fallar", async () => {
    const broken = deps({ catalog: async () => { throw new Error("sin conexión"); } });
    expect(await group("ultimos", "", broken)).toMatch(/no puedo mirar/);
    expect(await group("ayuda", "", deps({ catalog: broken.catalog }))).toMatch(/\/buscar/);
  });

  it("en privado busca lo que se escribe, sin necesitar órdenes", async () => {
    for (const text of ["/start", "Hola", "hola!", "Buenos días", "Hola, muy buenas tardes", "👍", "/loquesea"]) expect(await direct(text), text).toMatch(/Escribe qué producto buscas/);
    expect(await direct("cafetera")).toContain("Cafetera de goteo");
    expect(await direct("/buscar manta")).toContain("Manta de viaje");
    expect(await direct("hola busco patinete")).toMatch(/estás en nuestro grupo, envía aquí su enlace/);
  });

  it("a quien no está en el grupo no le añade productos, pero le enseña los que ya están", async () => {
    const known = "https://www.amazon.es/dp/B0ORDEN002?tag=otra-21";
    const text = await direct(known, deps(), withLink(known));
    expect(text).toContain("Ya estaba en Chollista: Manta de viaje");
    expect(text).not.toMatch(/amazon\.es|otra-21/);
    const other = "https://www.amazon.es/dp/B0ORDEN999";
    expect(await direct(other, deps(), withLink(other))).toMatch(/todavía no está[\s\S]*nuestro grupo: únete/);
    const list = "https://www.amazon.es/s?k=manta";
    expect(await direct(list, deps(), withLink(list))).toMatch(/no lleva a un producto/);
  });

  it("no conserva quién escribe", () => {
    expect(JSON.stringify(parseTelegramUpdate(chat("private", "manta")))).not.toContain("Ana");
    expect(parseTelegramUpdate({ update_id: 1, message: { ...chat("private", "x").message, from: { id: 6, is_bot: true } } })).toEqual({ kind: "ignored" });
  });

  it("consulta lo mismo que enseña la web, sin repetir productos", async () => {
    const items = await botCatalog();
    expect(items.length).toBeGreaterThan(20);
    expect(new Set(items.map((i) => i.productId)).size).toBe(items.length);
    const deals = await getDeals();
    expect(items.filter((i) => i.dealSince).map((i) => i.productId).sort()).toEqual([...new Set(deals.map((d) => d.productId))].sort());
  });
});

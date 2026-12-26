import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleGroupMessage, MAX_PRODUCTS, type GroupDeps } from "@/lib/telegram/group";
import { askedProducts } from "@/lib/telegram/replies";
import { parseTelegramUpdate, type GroupMessage } from "@/lib/telegram/update";

// Mensajes inventados. Nada sale a la red.
const A = "B0INVENTA1";
const B = "B0INVENTA2";
const C = "B0INVENTA3";
const dp = (asin: string, name = "") => `https://www.amazon.es/${name && `${name}/`}dp/${asin}`;
const asinOf = (i: number) => `B0VARIOS${String(i).padStart(2, "0")}`;

/** Mensaje tal como llega de Telegram, con sus enlaces señalados. `[texto](enlace)` es un enlace con palabras. */
function message(source: string, extra: object = {}): GroupMessage {
  const entities: object[] = [];
  let text = "";
  let rest = source;
  for (let m; (m = /\[([^\]]+)\]\((\S+?)\)|https?:\/\/\S+/.exec(rest)); rest = rest.slice(m.index + m[0].length)) {
    text += rest.slice(0, m.index);
    const shown = m[1] ?? m[0];
    entities.push({ type: m[1] ? "text_link" : "url", offset: text.length, length: shown.length, ...(m[1] && { url: m[2] }) });
    text += shown;
  }
  return parseTelegramUpdate({ update_id: 50, message: { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 9, is_bot: false }, text: text + rest, entities, ...extra } }, 99) as GroupMessage;
}
const answer = (question: string, text: string) => message(text, { reply_to_message: { from: { id: 99, is_bot: true }, text: question } });

async function run(m: GroupMessage, publish?: GroupDeps["publish"]) {
  const deps = {
    active: vi.fn(async () => true),
    publish: vi.fn<GroupDeps["publish"]>(publish ?? (async (_, p) => (p.name ? { outcome: "published", slug: p.slug, name: p.name } : { outcome: "needs_name", slug: null, name: null }))),
    reply: vi.fn<GroupDeps["reply"]>(async () => {}),
    onPublished: vi.fn(),
    allowance: { left: async () => Infinity, spend: vi.fn(async () => {}), shouldExplain: async () => true },
    onUnknown: vi.fn<GroupDeps["onUnknown"]>(async () => {}),
  };
  await handleGroupMessage(m, deps);
  expect(deps.reply.mock.calls.length).toBeLessThanOrEqual(1);
  return { ...deps, text: deps.reply.mock.calls[0]?.[1] ?? "", names: deps.publish.mock.calls.map(([, p]) => [p.asin, p.name]) };
}

describe("varios productos en un mensaje", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("los añade todos y contesta una sola vez, con sus fichas y sin vista previa", async () => {
    const r = await run(message(`${dp(A, "Freidora-de-aire-pequeña")}\n${dp(B, "Bascula-de-cocina")}\n${dp(A)}?th=1`));
    expect(r.names).toEqual([[A, "Freidora de aire pequeña"], [B, "Bascula de cocina"]]);
    expect(r.text).toContain("Añadidos a Chollista:\n• Freidora de aire pequeña\n");
    expect(r.text).toContain(`/producto/bascula-de-cocina-${B.toLowerCase()}`);
    expect(r.text.match(/afiliado/g)).toHaveLength(1);
    expect(r.reply).toHaveBeenCalledWith(expect.anything(), expect.anything(), { noPreview: true });
    expect(r.onPublished).toHaveBeenCalledOnce();
    expect(r.onPublished).toHaveBeenCalledBefore(r.reply);
  });

  it("da a cada producto un número de aviso distinto, siempre el mismo si Telegram lo repite", async () => {
    const m = message([1, 2, 3].map((i) => dp(asinOf(i), "Freidora-de-aire")).join("\n"));
    const ids = async () => (await run(m)).publish.mock.calls.map(([g]) => g.updateId);
    const first = await ids();
    expect(first[0]).toBe(50);
    expect(new Set(first).size).toBe(3);
    expect(first.slice(1).every((id) => id < 0)).toBe(true);
    expect(await ids()).toEqual(first);
  });

  it("no pone a un producto el nombre de otro, vaya encima, debajo o en la misma línea", async () => {
    const expected = [[A, "Freidora de aire pequeña"], [B, "Báscula de cocina digital"]];
    for (const text of [
      `Freidora de aire pequeña 39,99 €\n${dp(A)}\nBáscula de cocina digital\n${dp(B)}`,
      `${dp(A)}\nFreidora de aire pequeña\n${dp(B)}\nBáscula de cocina digital`,
      `Hola, os paso estos:\n${dp(A)}\nFreidora de aire pequeña\n${dp(B)}\nBáscula de cocina digital`,
      `1. ${dp(A)}\nFreidora de aire pequeña\n2. ${dp(B)}\nBáscula de cocina digital`,
      `Freidora de aire pequeña: ${dp(A)}\nBáscula de cocina digital: ${dp(B)}`,
      `Mirad\n${dp(A)} Freidora de aire pequeña\n${dp(B)} Báscula de cocina digital`,
      `[Freidora de aire pequeña](${dp(A)})\n[Báscula de cocina digital](${dp(B)})`,
      `Freidora de aire pequeña\n[Ver en Amazon](${dp(A)})\nBáscula de cocina digital\n[Ver en Amazon](${dp(B)})`,
    ]) expect((await run(message(text))).names, text).toEqual(expected);
  });

  it("pregunta de una vez los nombres que faltan, y los toma en orden de la respuesta", async () => {
    const r = await run(message(`${dp(A)}\n${dp(B, "Bascula-de-cocina")}\n${dp(C)}`));
    expect(r.text).toContain("• Bascula de cocina");
    expect(r.text).toContain(`1. ${dp(A)}\n2. ${dp(C)}`);
    expect(r.reply.mock.calls[0][2]).toEqual({ noPreview: true, ask: true });
    expect(askedProducts(r.text)).toEqual([A, C]);

    for (const text of ["Freidora de aire\nManta de sofá gris", "1. Freidora de aire\n\n2) Manta de sofá gris"]) {
      const named = await run(answer(r.text, text));
      expect(named.names).toEqual([[A, "Freidora de aire"], [C, "Manta de sofá gris"]]);
    }
    const half = await run(answer(r.text, "Freidora de aire"));
    expect(half.names).toEqual([[A, "Freidora de aire"], [C, null]]);
    expect(askedProducts(half.text)).toEqual([C]);
  });

  it("una pregunta por varios no se confunde con la de uno solo", () => {
    expect(askedProducts(`¿Qué es? (ref. ${A} ${B})`)).toEqual([A, B]);
    expect(askedProducts(`¿Qué es? (ref. ${A})`)).toEqual([A]);
    expect(askedProducts("hola")).toEqual([]);
  });

  it("dice qué no se ha añadido y por qué, sin dejar de añadir el resto", async () => {
    const r = await run(message(`${dp(A, "Freidora-de-aire")}\n${dp(B, "Escopeta-Airsoft-Muelle")}\n${dp(C, "Manta-de-sofa")}\nhttps://www.amazon.com/dp/B0INVENTA9`), async (_, p) =>
      p.asin === C ? { outcome: "blocked", slug: null, name: null } : { outcome: "existing", slug: p.slug, name: p.name },
    );
    expect(r.names.map(([asin]) => asin)).toEqual([A, C]);
    expect(r.text).toContain("Ya estaba en Chollista:\n• Freidora de aire");
    expect(r.text).toContain("Manta de sofa: no lo puedo añadir");
    expect(r.text).toContain("es de Amazon de otro país");
    expect(r.text).not.toMatch(/escopeta/i);
    expect(r.onPublished).not.toHaveBeenCalled();
  });

  it(`mira ${MAX_PRODUCTS} como mucho, y lo dice`, async () => {
    const r = await run(message(Array.from({ length: 13 }, (_, i) => dp(asinOf(i), "Manta-de-sofa-de-microfibra-extrasuave-y-reversible-para-toda-la-familia-en-color-gris-antracita")).join("\n")));
    expect(r.publish).toHaveBeenCalledTimes(MAX_PRODUCTS);
    expect(r.text).toContain("Solo miro los 10 primeros productos de cada mensaje. Envía los demás en otro, sin repetir estos");
    expect(r.text.length).toBeLessThan(4096);
  });

  it("si falla a medias cuenta lo que ha hecho; si falla antes de empezar, Telegram lo repite", async () => {
    const m = message(`${dp(A, "Freidora-de-aire")}\n${dp(B, "Manta-de-sofa")}`);
    const half = await run(m, async (_, p) => {
      if (p.asin === B) throw new Error("sin conexión");
      return { outcome: "published", slug: p.slug, name: p.name };
    });
    expect(half.onPublished).toHaveBeenCalledOnce();
    expect(half.text).toMatch(/Freidora de aire[\s\S]*Vuelve a enviarlos/);
    await expect(run(m, async () => { throw new Error("sin conexión"); })).rejects.toThrow("sin conexión");
  });

  it("al editar un mensaje añade lo nuevo, y calla si no hay nada nuevo que decir", async () => {
    const edit = (source: string) => ({ ...message(source), edited: true });
    const fixed = await run(edit(`${dp(A, "Freidora-de-aire")}\n${dp(B, "Manta-de-sofa")}`), async (_, p) => ({ outcome: p.asin === A ? "existing" : "published", slug: p.slug, name: p.name }));
    expect(fixed.text).toMatch(/Añadido a Chollista:\n• Manta de sofa[\s\S]*Ya estaba en Chollista:\n• Freidora de aire/);
    for (const outcome of ["existing", "blocked", "limit"] as const) expect((await run(edit(dp(A, "Freidora-de-aire")), async (_, p) => ({ outcome, slug: p.slug, name: p.name }))).text, outcome).toBe("");
    expect((await run(edit(dp(A)))).text).toBe("");
    expect((await run(edit("https://www.amazon.fr/dp/B0INVENTA1"))).text).toBe("");
    // Quien contestó con un nombre que no valía puede corregirlo ahí mismo.
    expect((await run({ ...answer(`¿Qué producto es? (ref. ${A})`, "Freidora de aire"), edited: true })).text).toContain("Añadido a Chollista: Freidora de aire");
    const raw = parseTelegramUpdate({ update_id: 1, edited_message: { message_id: 7, chat: { id: -5, type: "group" }, from: { id: 9 }, text: "x" } });
    expect(raw).toMatchObject({ kind: "group", edited: true });
    expect(parseTelegramUpdate({ update_id: 1, edited_message: { message_id: 7, chat: { id: 5, type: "private" }, from: { id: 9 }, text: "x" } })).toEqual({ kind: "ignored" });
  });

  it("no contesta dos veces a un aviso repetido", async () => {
    const r = await run(message(`${dp(A)}\n${dp(B)}`), async () => ({ outcome: "duplicate", slug: null, name: null }));
    expect(r.reply).not.toHaveBeenCalled();
  });
});

describe("enlaces que no valen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("explica qué le pasa a cada uno", async () => {
    const why = async (link: string) => (await run(message(link))).text;
    expect(await why("https://www.amazon.fr/dp/B0INVENTA1")).toMatch(/es de Amazon de otro país/);
    expect(await why("https://www.amazon.es/s?k=freidora")).toMatch(/no lleva a un producto/);
    expect(await why("https://www.amazon.es/hz/wishlist/ls/ABC")).toMatch(/no lleva a un producto/);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("sin red"); }));
    expect(await why("https://amzn.eu/d/abc")).toMatch(/no funciona ahora mismo/);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    expect(await why("https://amzn.eu/d/abc")).toMatch(/no funciona ahora mismo/);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    expect(await why("https://amzn.eu/d/abc")).toMatch(/No reconozco ese enlace/);
    // bit.ly puede ser de cualquier cosa: no molesta.
    expect(await why("https://bit.ly/abc")).toBe("");
  });
});

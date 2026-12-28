import { afterEach, describe, expect, it, vi } from "vitest";
import { products } from "@/data/products";
import { handleGroupMessage, type GroupDeps } from "@/lib/telegram/group";
import { checkAnswer, checkName, guessCategory, nameInText, nameInUrl } from "@/lib/telegram/group-rules";
import { parseTelegramUpdate, type GroupMessage } from "@/lib/telegram/update";

// Mensajes inventados. Nada sale a la red.
const ASIN = "B07XLML2YS";
const page = `https://www.amazon.es/dp/${ASIN}`;
const named = `https://www.amazon.es/Botella-T%C3%A9rmica-Acero-Inoxidable/dp/${ASIN}/ref=sr_1?tag=otra-21`;
const msg = (extra: Partial<GroupMessage> = {}): GroupMessage => ({ kind: "group", updateId: 1, chatId: -5, messageId: 7, text: "", links: [], linkTexts: [], replyToBot: null, command: null, sender: null, edited: false, ...extra });
const redirect = (to: string) => vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 301, headers: { location: to } })));

/** Se comporta como la función de la base de datos con un producto nuevo. */
async function run(m: GroupMessage, extra: Partial<Pick<GroupDeps, "active" | "publish">> = {}) {
  const deps = {
    active: vi.fn(async () => true),
    publish: vi.fn<GroupDeps["publish"]>(async (_, p) => (p.name ? { outcome: "published", slug: p.slug, name: p.name } : { outcome: "needs_name", slug: null, name: null })),
    reply: vi.fn<GroupDeps["reply"]>(async () => {}),
    onPublished: vi.fn(),
    onUnknown: vi.fn<GroupDeps["onUnknown"]>(async () => {}),
  };
  await handleGroupMessage(m, { ...deps, ...extra });
  return { ...deps, text: deps.reply.mock.calls[0]?.[1] ?? null };
}

describe("grupo de Telegram", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("publica con el nombre que trae la dirección y contesta con la ficha", async () => {
    const r = await run(msg({ links: [named] }));
    expect(r.publish).toHaveBeenCalledWith(expect.anything(), { asin: ASIN, name: "Botella Térmica Acero Inoxidable", slug: "botella-termica-acero-inoxidable-b07xlml2ys", categoryId: "cocina" });
    expect(r.onPublished).toHaveBeenCalledBefore(r.reply);
    expect(r.text).toContain("/producto/botella-termica-acero-inoxidable-b07xlml2ys");
    expect(r.text).not.toContain("afiliado");
    expect(r.text).not.toMatch(/amazon\.es|otra-21/);
  });

  it("averigua los enlaces acortados y conserva el nombre de la dirección", async () => {
    redirect(named);
    expect((await run(msg({ links: ["https://amzn.eu/d/abc"] }))).publish).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ asin: ASIN, name: "Botella Térmica Acero Inoxidable" }));
  });

  it("si no hay nombre lo apunta sin preguntar, y si alguien lo dice lo publica", async () => {
    const asked = await run(msg({ text: `Quiero esto ${page}`, links: [page] }));
    expect(asked.reply).toHaveBeenCalledWith(expect.anything(), expect.stringContaining(`(ref. ${ASIN})`));
    expect(asked.text).not.toMatch(/\?|[Rr]esponde/);
    expect(asked.onPublished).not.toHaveBeenCalled();
    const answered = await run(msg({ text: "botella térmica de 1 litro", replyToBot: asked.text }));
    expect(answered.text).toContain("Añadido a Chollista: Botella térmica de 1 litro");
    // Lo que no es un nombre es conversación: ni se publica ni se contesta.
    for (const text of ["a 5 € botella térmica", "gracias", "Muchas gracias", "vale perfecto", "ok, genial", "qué bien funciona", "Gracias bot"]) {
      const chat = await run(msg({ text, replyToBot: asked.text }));
      expect(chat.publish, text).not.toHaveBeenCalled();
      expect(chat.reply, text).not.toHaveBeenCalled();
    }
  });

  it("no contesta a la conversación normal ni en grupos sin autorizar", async () => {
    const chat = await run(msg({ text: "hola", links: ["https://ejemplo.com/x"], replyToBot: null }));
    expect(chat.active).not.toHaveBeenCalled();
    expect(chat.reply).not.toHaveBeenCalled();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const other = await run(msg({ links: ["https://amzn.eu/d/abc"] }), { active: async () => false });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(other.reply).not.toHaveBeenCalled();
  });

  it("admite los enlaces link.amazon, y no confunde su código con un producto", async () => {
    redirect(named);
    const short = "https://link.amazon/B0bqTNTqz";
    expect((await run(msg({ links: [short] }))).publish).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ asin: ASIN }));
    redirect("https://ejemplo.com/otra");
    const lost = await run(msg({ links: ["https://link.amazon/B0ABCDEFGH"] }));
    expect(lost.publish).not.toHaveBeenCalled();
    expect(lost.text).toMatch(/No reconozco ese enlace/);
  });

  it("avisa, sin abrirlo, de un enlace desconocido que parece de Amazon", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const link of ["https://amzlinks.example/x", "https://amzn.asia/d/x", "https://www.amazon-ofertas.net/x"]) expect((await run(msg({ links: [link] }))).text, link).toMatch(/No reconozco ese enlace/);
    expect((await run(msg({ links: ["https://amzn.asia/d/x"] }), { active: async () => false })).reply).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explica lo que no puede publicar", async () => {
    expect((await run(msg({ links: ["https://www.amazon.com/dp/B07XLML2YS"] }))).text).toMatch(/amazon\.es/);
    expect((await run(msg({ links: [page, "https://www.amazon.es/dp/B0CPMDY8GL"] }))).text).toContain("Apuntados 2 productos");
    const topic = await run(msg({ links: [`https://www.amazon.es/Escopeta-Airsoft-Muelle/dp/${ASIN}`] }));
    expect(topic.publish).not.toHaveBeenCalled();
    expect(topic.text).toMatch(/no lo publicamos/);
    const unbranded = await run(msg({ links: [`https://www.amazon.es/Generico-Cepillo-Limpieza-Electrico/dp/${ASIN}`] }));
    expect(unbranded.publish).not.toHaveBeenCalled();
    expect(unbranded.text).toMatch(/figura en Amazon sin marca/);
    expect((await run(msg({ links: [page] }), { publish: async () => ({ outcome: "blocked", slug: null, name: null }) })).text).toMatch(/no lo puedo añadir/);
    expect((await run(msg({ links: [page] }), { publish: async () => ({ outcome: "duplicate", slug: null, name: null }) })).reply).not.toHaveBeenCalled();
  });

  it("publica un mensaje reenviado sin preguntar: solo toma el nombre corto del producto", async () => {
    // Mismo formato y mismas redirecciones que el primer reenvío real.
    const link = "https://link.amazon/B0bqTNTqz";
    const text = `Catchmaster 100i – Trampas para Cucarachas 30 Piezas – Trampas Cucarachas Adhesivas de máxima Calidad – Sin Veneno ni Biocidas – Seguras para Niños y Mascotas – Adhesivo Natural\n\nPrecio: 17,99€\n\nReseña: "LO MAS EFECTIVO QUE HE COMPRADO"\n\n🔰Enlace: ${link}`;
    const hops: Record<string, string> = { [link]: "https://amzlinks.in/B0bqTNTqz", "https://amzlinks.in/B0bqTNTqz": `https://www.amazon.es/dp/${ASIN}?th=1&linkCode=sl2&tag=otra-21` };
    vi.stubGlobal("fetch", vi.fn(async (u: URL) => new Response(null, { status: 302, headers: { location: hops[String(u)] } })));
    const m = parseTelegramUpdate({ update_id: 1, message: { message_id: 7, chat: { id: -5, type: "supergroup" }, from: { id: 9, is_bot: false }, photo: [], caption: text, caption_entities: [{ type: "url", offset: text.indexOf("https"), length: link.length }], forward_origin: { type: "channel" } } }) as GroupMessage;
    const r = await run(m);
    expect(r.publish).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ asin: ASIN, name: "Catchmaster 100i – Trampas para Cucarachas 30 Piezas" }));
    expect(r.text).not.toMatch(/ref\./);
    // El nombre de la dirección, que lo pone Amazon, manda sobre el texto.
    expect((await run(msg({ text, links: [named] }))).text).toContain("Botella Térmica Acero Inoxidable");
    expect((await run(msg({ text: "Vaper de menta", links: [page] }))).text).toMatch(/no lo publicamos/);
  });

  it("filtra los nombres", () => {
    for (const name of ["Nintendo Switch OLED", "Botella térmica 1 L", "Cámara TP-Link Tapo C200", "  Pistola   de silicona 🔥 ", "Conos de tráfico"]) expect(checkName(name), name).toMatchObject({ ok: true });
    expect(checkName("  pistola   de silicona 🔥 ")).toEqual({ ok: true, name: "Pistola de silicona" });
    for (const name of ["Botella", "a b", "¿Me lo compras?", "Botella a 5 euros", "Botella muy barata", "Mira www.x.es ya", "Entra en midominio.com ahora", "Llama al 612 345 678", "Sigue a @alguien ya", "x".repeat(130), "12345 67890", "العربية نص"]) expect(checkName(name), name).toEqual({ ok: false, reason: "invalid" });
    for (const name of ["Vaper desechable sabor menta", "Navaja automática negra", "Menuda PUTA mierda"]) expect(checkName(name), name).toEqual({ ok: false, reason: "topic" });
  });

  it("conserva las pulgadas y no confunde con ellas unas palabras entre comillas", () => {
    for (const [raw, name] of [
      ['Amazon Kindle (última generación), pantalla de 6", 16GB', "Amazon Kindle (última generación), pantalla de 6 pulgadas, 16GB"],
      ["Monitor Samsung 27” curvo", "Monitor Samsung 27 pulgadas curvo"],
      ["Portátil HP 15,6'' Full HD", "Portátil HP 15,6 pulgadas Full HD"],
      ['Televisor LG 43 "', "Televisor LG 43 pulgadas"],
      ['Llave de vaso 1/2" larga', "Llave de vaso 1/2 pulgada larga"],
      ['Soporte para TV de 32" a 55"', "Soporte para TV de 32 pulgadas a 55 pulgadas"],
      ['Taza "Los años 80" de cerámica', "Taza Los años 80 de cerámica"],
      ['Puzzle “Venecia 1000” para adultos', "Puzzle Venecia 1000 para adultos"],
    ]) expect(checkName(raw), raw).toEqual({ ok: true, name });
    expect(nameInText('Amazon Kindle (última generación), pantalla de 6", 16GB\nCon luz integrada')).toBe("Amazon Kindle (última generación)");
    expect(nameInText('Kindle con pantalla de 6", 16GB')).toBe("Kindle con pantalla de 6 pulgadas");
  });

  it("no toma por nombre una respuesta que no lo es", () => {
    for (const text of ["no lo sé", "No sé, una cafetera", "ni idea", "yo que sé", "luego te digo", "Para la cocina", "ya está, gracias"]) expect(checkAnswer(text), text).toMatchObject({ ok: false });
    for (const text of ["Crema para mi bebé", "Frigorífico No Frost", "No Frost Combi Bosch", "Tetera de cristal", "Té verde matcha", "Xiaomi Mi Band 9"]) expect(checkAnswer(text), text).toMatchObject({ ok: true });
  });

  it("quita el reclamo que va delante del nombre, y solo un reclamo no es un nombre", () => {
    expect(nameInText("🔥 CHOLLO 🔥 Aspirador escoba sin cable por 59€")).toBe("Aspirador escoba sin cable");
    expect(nameInText("OFERTA DEL DÍA: Freidora de aire Cosori")).toBe("Freidora de aire Cosori");
    for (const text of ["Ofertón del día", "Oferta flash de hoy", "CHOLLO"]) expect(nameInText(text), text).toBeNull();
  });

  it("saca el nombre del mensaje solo si parece el de un producto", async () => {
    expect(nameInText("🔥 Cafetera Philips LatteGo 2200\nDe 399€ a 249€ (-38%)")).toBe("Cafetera Philips LatteGo 2200");
    for (const text of ["Quiero esta botella para mi casa", "¿Alguien la tiene?", "Corred que vuela", "Mínimo histórico de Amazon", "Solo 19,99 €", "Últimas unidades a la venta", "Bajada de precio brutal", "Únete a nuestro canal ya", ""]) expect(nameInText(text), text).toBeNull();
    expect(nameInText("🔥 CHOLLAZO DEL DÍA 🔥\nColágeno Bebible – Primabiotic Collagen 10 000 mg | 30 Botellitas de 30 ml (900 ml)")).toBe("Colágeno Bebible – Primabiotic Collagen 10 000 mg");
    expect(nameInText("Altavoz " + "portátil ".repeat(20))!.length).toBeLessThanOrEqual(80);
    const r = await run(msg({ text: `Botella térmica Chilly's 500ml ${page}`, links: [page] }));
    expect(r.text).toContain("Añadido a Chollista: Botella térmica Chilly's 500ml");
  });

  it("entiende frases corrientes sin preguntar el nombre", () => {
    const names: [string, string][] = [
      ["Quiero esta freidora de aire Cecotec", "Freidora de aire Cecotec"],
      ["Hola, os paso una botella térmica de acero", "Botella térmica de acero"],
      ["Mira lo que he encontrado en Amazon: Botella térmica de acero", "Botella térmica de acero"],
      ["Producto: Freidora de aire Cecotec", "Freidora de aire Cecotec"],
      ["¡Freidora de aire Cecotec 5L!", "Freidora de aire Cecotec 5L"],
      ["Quiero esta cafetera Philips", "Cafetera Philips"],
      ["(Nuevo) Freidora de aire Cecotec", "Freidora de aire Cecotec"],
      ["Cuchillos chuleteros", "Cuchillos chuleteros"],
      ["#publi Freidora de aire Cecotec #cocina", "Freidora de aire Cecotec"],
      ["Freidora de aire Cecotec PVP 59,99€ -20% dto", "Freidora de aire Cecotec"],
      // Marcas y productos con palabras que también se usan al hablar.
      ...["Cámara TP-Link Tapo C200", "Amazon Echo Dot 5.ª generación", "Amazon Basics Pilas alcalinas AA", "Carro de la compra plegable", "Caja para té de bambú", "Camiseta 100 % algodón orgánico"].map((n): [string, string] => [n, n]),
    ];
    expect(names.map(([text]) => [text, nameInText(text)])).toEqual(names);
  });

  it("no publica como nombre un saludo, una opinión ni un reclamo", () => {
    for (const text of ["Un saludo para todos", "Mañana quedamos a las 8", "Llamad a Marta Ruiz García", "Feliz Navidad a todos", "Lo uso todos los días", "Para los que tenéis perro", "Muy recomendable para el verano", "Valoración 4,5 estrellas de 1.200 opiniones", "Código: AHORRA20 al tramitar", "Busco un regalo para el abuelo", "¡Qué pasada de producto!", "Para la cocina", "Muy chulo", "Quiero esta botella para mi casa", "Se lo he regalado a mi hermana"]) expect(nameInText(text), text).toBeNull();
  });

  it("lee el nombre de la dirección y elige categoría", () => {
    expect(nameInUrl(page)).toBeNull();
    expect(nameInUrl("https://www.amazon.es/%E0%A4%A/dp/B07XLML2YS")).toBeNull();
    expect(guessCategory("Auriculares Bluetooth inalámbricos")).toBe("tecnologia");
    expect(guessCategory("Cosa rarísima sin pistas")).toBe("otros");
  });

  it("arregla los nombres en mayúsculas, sin tocar siglas ni referencias", () => {
    const names: [string, string][] = [
      ["ZAPATILLAS BROOKS REVEL", "Zapatillas Brooks Revel"],
      ["CINTURÓN TOMMY HILFIGER", "Cinturón Tommy Hilfiger"],
      ["CAFETERA DE GOTEO HP LED M110W", "Cafetera de Goteo HP LED M110W"],
      ["HP LaserJet M110w 7MD66F", "HP LaserJet M110w 7MD66F"],
      ["BELLISSIMA Imetec Steam Elixir", "BELLISSIMA Imetec Steam Elixir"],
    ];
    for (const [raw, name] of names) expect(checkName(raw)).toEqual({ ok: true, name });
    expect(nameInText("ZAPATILLAS MUNICH GRESCA\n49,95€")).toBe("Zapatillas Munich Gresca");
  });

  it("no toma «0,0 %» por un descuento ni sigue leyendo en la frase siguiente", () => {
    expect(nameInText("Heineken Cerveza Lager, 0,0% Alcohol")).toBe("Heineken Cerveza Lager, 0,0% Alcohol");
    expect(nameInText("Cafetera Philips 2200 -12,5%")).toBe("Cafetera Philips 2200");
    expect(nameInText("IMPERIO Fibras Capilares y Densificador de Cabello Algodón natural. Llena los huecos")).toBe("IMPERIO Fibras Capilares y Densificador de Cabello Algodón natural");
  });

  it("no confunde con un tema excluido lo que solo se le parece", () => {
    for (const name of ["Grinder de café manual", "Coffee grinder eléctrico", "Bolso de piel color tabaco", "Navaja de afeitar clásica"]) expect(checkName(name), name).toMatchObject({ ok: true });
    for (const name of ["Grinder metálico 4 piezas", "Tabaco de liar", "Navaja suiza", "Pistola de aire comprimido 4,5 mm", "Succionador de clítoris", "Líquido con nicotina", "Papel de fumar slim"]) expect(checkName(name), name).toEqual({ ok: false, reason: "topic" });
  });

  it("quita las palabras sueltas del final de un título cortado", () => {
    const names: [string, string][] = [
      ["Easyworkz Diego Cafetera Italiana de Acero Inoxidable para Cocina de", "Easyworkz Diego Cafetera Italiana de Acero Inoxidable para Cocina"],
      ["Venen Engel 4 equipo masaje doméstico por presoterapia con botas para las", "Venen Engel 4 equipo masaje doméstico por presoterapia con botas"],
      ["Botella de acero con tapa y,", "Botella de acero con tapa"],
      ["Crema facial con vitamina A", "Crema facial con vitamina A"],
      ["Cámara de seguridad EN", "Cámara de seguridad EN"],
    ];
    for (const [raw, name] of names) expect(checkName(raw)).toEqual({ ok: true, name });
  });

  it("acierta la categoría o la deja en Otros, sin poner una equivocada", () => {
    const real = products.map((p) => ({ name: p.name, right: p.categoryId, guess: guessCategory(p.name) }));
    expect(real.filter((r) => r.guess !== r.right && r.guess !== "otros")).toEqual([]);
    expect(real.filter((r) => r.guess === r.right).length / real.length).toBeGreaterThan(0.8);
    // Nombres tal como los abrevia Amazon en la dirección. El primero es el de la primera prueba real.
    const names: [string, string][] = [
      ["Masajeador Eléctrico Cuero Cabelludo Impermeable", "cuidado-personal"],
      // Publicados el 26 de diciembre.
      ["BELLISSIMA Imetec Steam Elixir", "cuidado-personal"],
      ["Moroccanoil Espuma Control De Rizos", "cuidado-personal"],
      ["Venen Engel 4 equipo masaje doméstico por presoterapia con botas", "cuidado-personal"],
      ["Regenail Fortalecedor de Uñas con Biotina", "belleza"],
      ["Trampas para Cucarachas 30 Piezas", "basicos-casa"],
      ["TRU NIAGEN Suplemento NAD Clínicamente Estudiado", "alimentacion"],
      ["Mahou Clásica, Cerveza Lager Dorada", "alimentacion"],
      ["El Aguila Sin Filtrar Cerveza Lager Especial Pack Lata", "alimentacion"],
      ["G7 Original Suplemento De Silicio Líquido Vegano. 1 Litro", "alimentacion"],
      ["LactoJoy Pastillas de Lactasa 14.500 FCC I Tratamiento de Comprimidos para", "alimentacion"],
      ["MAURTEN Gel 100 Energy Gel", "alimentacion"],
      ["1 Kg de Café En Grano Natural Classico, tueste medio, Puro arabica", "alimentacion"],
      // Publicados el 27 de diciembre.
      ["Paulaner Hefe Weissbier Cerveza Trigo Alemana Pack Botella", "alimentacion"],
      ["Boiron Magnesium Duo Fatiga 80 Comprimidos", "alimentacion"],
      ["Arkopharma Arkoflex Colágeno Total Duplo 2x390gr", "alimentacion"],
      ["Hyperice Normatec 3 Legs Botas de Compresion Recuperacion Pierna Estandar", "cuidado-personal"],
      ["Retainer Fresh, tabletas limpiadoras para retenedores 36 tabletas", "cuidado-personal"],
      ["Steelcase Silla ergonómica de Oficina: Gesture", "limpieza-hogar"],
      ["Yum Asia Tsuki Mini arrocera", "cocina"],
      ["Heineken Cerveza Lager, 0. Alcohol", "alimentacion"],
      ["Total 10 – Juego de Mesa de Cartas Rummy Familiares y Adultos", "ninos-familia"],
      ["Bellissima Steam Ceramic & Argan Oil Plancha de Vapor", "cuidado-personal"],
      ["Saco térmico de semillas de trigo", "otros"],
      ["Ivvi Hip and Joint Complemento Alimenticio Perros Articulaciones", "otros"],
      ["Patagonia Retro - Chaleco de forro polar para hombre", "moda"],
      ["HP LaserJet M110w 7MD66F", "tecnologia"],
      ["Vasco V4 Traductor 113 idiomas", "tecnologia"],
      ["NYX PROFESSIONAL MAKEUP Ultimate Utopia", "belleza"],
      ["Lee Legendary Jeans Worn Hombre", "moda"],
      // Publicados el 28 de diciembre.
      ["HexClad Comal Hybrid Antiadherente de 30 cm", "cocina"],
      ["Skyn Elite Preservativos Ultrafinos Sin Látex", "cuidado-personal"],
      ["TRX GO - Sistema de Entrenamiento en suspensión", "otros"],
      ["Zapatillas Brooks Revel", "moda"],
      ["Cinturón Tommy Hilfiger", "moda"],
      ["Vaqueros Only Mujer", "moda"],
      ["Calcetines Tommy Hilfiger", "moda"],
      ["Chaqueta Bomber Jack&Jones", "moda"],
      ["Adidas Hombre Entrada26 Graphic Jersey Shirt", "moda"],
      ["Zapatillas Invierno Pantuflas Confortables Antideslizante", "moda"],
      ["Zapatillas Geox Niñas", "moda"],
      ["Zapatillas de running Asics", "moda"],
      ["Pack de 3 camisetas básicas", "moda"],
      // Nombran una prenda y son otra cosa.
      ["Organizador de zapatos para armario", "limpieza-hogar"],
      ["Perchas para pantalones", "limpieza-hogar"],
      ["Plancha de vapor para camisas", "limpieza-hogar"],
      ["Muñeca con vestido de fiesta", "ninos-familia"],
      ["Abrigo para perro impermeable", "otros"],
      ["Juguete para gatos con plumas", "otros"],
      // Llevan una palabra de alimentación y son otra cosa.
      ["Cafetera para café en cápsulas", "cocina"],
      ["Jarra de cerveza de cristal", "cocina"],
      ["Molde para galletas de Navidad", "cocina"],
      ["Almirón, Galletas para Bebé", "ninos-familia"],
      ["Arencia Vitamina C Booster Shot Serum con glutatión", "belleza"],
      ["Suplemento de omega 3 para perros", "otros"],
      ["Cepillo Eléctrico de Limpieza Giratorio", "limpieza-hogar"],
      ["Mascarilla Capilar Reparadora", "cuidado-personal"],
      ["Mascarilla FFP2 Homologada", "otros"],
      ["Batería Externa 10000mAh Carga Rápida", "tecnologia"],
      ["Tabla de Cortar Bambú Grande", "cocina"],
      ["Aspirador Mano Coche Potente", "limpieza-hogar"],
      ["Pastillas Lavavajillas Todo en 1", "basicos-casa"],
      ["Báscula digital de alimentos", "cocina"],
      ["Tarros herméticos cristal con tapa", "cocina"],
      ["Bayetas de microfibra pack 10", "basicos-casa"],
      ["Colchón viscoelástico 150x190", "limpieza-hogar"],
      ["Aire acondicionado portátil", "limpieza-hogar"],
      ["Protector de pantalla cristal templado", "tecnologia"],
      ["Máscara de pestañas volumen", "belleza"],
      ["Pasta de dientes Colgate", "cuidado-personal"],
      ["Silla de coche grupo 1 2 3", "ninos-familia"],
      ["Soporte de móvil para coche", "tecnologia"],
      // De mascotas, deporte, jardín o coche: no tienen sección, aunque lleven una palabra que sí.
      ["Cama para perro lavable", "otros"],
      ["Mochila de senderismo 40L", "otros"],
      ["Funda para el coche", "otros"],
      ["Tabla de equilibrio gimnasio", "otros"],
    ];
    expect(names.map(([n]) => [n, guessCategory(n)])).toEqual(names);
  });

  it("reconoce solo las respuestas a sus propios mensajes, sin guardar quién escribe", () => {
    const update = (from: number) => ({ update_id: 1, message: { message_id: 2, chat: { id: -5, type: "group" }, from: { id: 5, first_name: "Ana" }, text: "Botella", reply_to_message: { from: { id: from, is_bot: true }, text: `Hola (ref. ${ASIN})` } } });
    expect(parseTelegramUpdate(update(99), 99)).toEqual(msg({ messageId: 2, text: "Botella", replyToBot: `Hola (ref. ${ASIN})` }));
    expect(parseTelegramUpdate(update(98), 99)).toMatchObject({ replyToBot: null });
    expect(parseTelegramUpdate({ update_id: 1, message: { message_id: 2, chat: { id: -5, type: "group" }, from: { id: 6, is_bot: true }, text: "x" } }, 99)).toEqual({ kind: "ignored" });
  });
});

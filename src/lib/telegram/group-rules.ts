/**
 * Filtros automáticos de lo que llega por Telegram, de grupos y de canales: sustituyen a la revisión de una persona.
 * Son funciones puras, sin red ni base de datos. Las reglas se explican en docs/GRUPO.md.
 */
import { slugify } from "../admin/forms";
import { hasLink } from "../catalog/validators";
import { normalize } from "../format";
import type { CategoryId } from "../types";

const MIN_NAME = 5;
const MAX_NAME = 120;

/** Temas que no se publican. Se comparan con el nombre sin tildes ni mayúsculas, por palabras enteras. */
const BLOCKED = [
  // Contenido para adultos
  "sexo", "sexual(?:es)?", "eroticos?", "eroticas?", "porno\\w*", "vibrador(?:es)?", "consolador(?:es)?", "dildos?", "satisfyer", "bdsm", "lubricante intimo", "masturbador(?:es)?", "succionador(?:es)?(?: de)? clitoris", "plug anal", "huevos? vibrador(?:es)?", "lenceria erotica",
  // Tabaco y drogas
  "(?<!(?:color|marron|tono) )tabaco", "cigarrillos?", "cigarros?", "nicotina", "papel de (?:fumar|liar)", "vaper?s?", "vapeador(?:es)?", "cachimbas?", "shishas?", "marihuana", "cannabis", "cbd", "grinder(?! (?:de |para )?(?:cafe|coffee|especias|pimienta|carne))(?<!(?:coffee|cafe|angle|meat|spice) grinder)",
  // Armas
  "escopetas?", "rifles?", "municion(?:es)?", "airsoft", "balines", "carabinas?", "pistolas? de (?:aire comprimido|co2|fogueo)", "ballestas?", "navajas?(?! (?:de )?(?:afeitar|barbero|barberia))", "machetes?", "puno americano", "spray (?:de )?(?:pimienta|defensa)", "taser",
  // Insultos y odio
  "put[ao]s?", "gilipollas", "cabron(?:es|a|as)?", "maric(?:on|ones|a|as)", "mierdas?", "nazis?", "hitler", "pollas?",
];
const blocked = new RegExp(`(?<![a-z0-9])(?:${BLOCKED.join("|")})(?![a-z0-9])`);

const mentionsBlocked = (text: string) => blocked.test(normalize(text.replace(/https?:\/\/\S+/g, " ")));

/** Sin datos de Amazon no se puede afirmar nada sobre el precio. */
const PRICE_CLAIM = /€|%|(?<![a-z0-9])(?:euros?|gratis|ofertas?|ofertones|descuentos?|chollos?|chollazos?|rebajad[oa]s?|rebajas?|barat[oa]s?|cupon(?:es)?)(?![a-z0-9])/;
const CONTACT = /@|(?:\d[\s.-]?){9,}|\b[a-z0-9-]+\.(?:com|es|net|org|io|me|info|shop|store|online|ly)\b/;

export type NameCheck = { ok: true; name: string } | { ok: false; reason: "invalid" | "topic" };

/** «6"» son 6 pulgadas: las comillas se quitan de los nombres y sin esto la medida quedaría en «6». Las que rodean unas palabras no son medidas. */
const inches = (text: string) =>
  text
    .replace(/(^|[\s(])["“”](?=\S)([^"“”]*)["“”](?=$|[\s,.;:)])/g, "$1$2")
    .replace(/((?:\d+[/.,])?\d+)\s?(?:["“”″]|''|’’|´´)(?![\p{L}\p{N}])/gu, (_, n: string) => `${n} ${/^1(?:\/\d+)?$/.test(n) ? "pulgada" : "pulgadas"}`);

/** Amazon corta los títulos largos por cualquier sitio: «Cafetera italiana para cocina de». En mayúscula puede ser parte del nombre. */
const CUT_ENDING = /(?:[\s,;:.-]+(?:de|del|la|el|los|las|un|una|unos|unas|para|por|con|sin|en|y|e))+$/;

/** «ZAPATILLAS BROOKS REVEL» pasa a «Zapatillas Brooks Revel». Las siglas («HP», «LED») y las referencias («M110W») se quedan igual. */
function calm(name: string): string {
  if (/\p{Ll}/u.test(name) || (name.match(/\p{Lu}{4,}/gu)?.length ?? 0) < 2) return name;
  return name.replace(/[\p{L}\p{N}]+/gu, (word) => {
    if (LINKING.has(normalize(word))) return word.toLowerCase();
    return word.length < 4 || /\d/.test(word) ? word : word[0] + word.slice(1).toLowerCase();
  });
}

/** «0,0 %» y «100 %» hablan de la composición, no de un descuento. */
const COMPOSITION = /\b(?:100|0(?:[.,]0)?) ?%/g;

/** Deja el nombre listo para publicar, o dice por qué no vale. */
export function checkName(raw: string): NameCheck {
  const name = calm(inches(raw)
    .replace(/[\p{C}\p{Z}\s]+/gu, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{20E3}<>«»"*_`|]/gu, "")
    .replace(/ {2,}/g, " ")
    .replace(/^[\s.,:;-]+|[\s.,:;-]+$/g, "")
    .replace(CUT_ENDING, ""));
  const plain = normalize(name);
  if (blocked.test(plain)) return { ok: false, reason: "topic" };
  const words = plain.split(/[^a-z0-9]+/).filter((w) => /[a-z]{2}/.test(w));
  const bad = name.length < MIN_NAME || name.length > MAX_NAME || words.length < 2 || /[?¿!¡]/.test(name) || hasLink(name) || CONTACT.test(plain) || PRICE_CLAIM.test(plain.replace(COMPOSITION, ""));
  return bad ? { ok: false, reason: "invalid" } : { ok: true, name: name[0].toUpperCase() + name.slice(1) };
}

/** Nombre que Amazon pone en la dirección de la ficha («/Botella-de-acero/dp/…»), si lo lleva. */
export function nameInUrl(url: string): string | null {
  const segment = /^https:\/\/www\.amazon\.es\/([^/]+)\/dp\//.exec(url)?.[1];
  if (!segment) return null;
  try {
    return decodeURIComponent(segment).replace(/-+/g, " ").trim() || null;
  } catch {
    return null;
  }
}

/** Palabras de conversación o de anuncio: si aparecen, la frase no es el nombre de un producto. */
const CHATTY = /\b(?:quiero|quisiera|queria|busco|necesito|alguien|alguno|hola|buen[oa]s|gracias|saludos?|abrazos?|feliz|felices|mirad?|miren|vistazo|esto|esta|este|estos|estas|eso|que|me|os|nos|te|se|yo|tu|mi|mis|lo|nuestr[oa]s?|todos|he|ha|hay|es|son|era|tengo|tiene|teneis|tienes?|uso|usado|encanta|gusta|mola|ideal|genial|perfect[oa]|pasada|locura|compro|comprar|compra|comprado|regalado|regalar|corred?|corre|vuela|vuelan|aprovecha|recomienda|recomendais|recomiendo|recomendable|opinais|opiniones|estrellas|enlace|link|aqui|amazon|precio|calidad precio|minimo|historico|hoy|ayer|ahora|publicidad|publi|disponible|envio|vendido|codigo|tramitar|resenas?|valoracion(?:es)?|ultimas?|bajada|bajon|brutal|increible|ventas|canal|grupo|unete|suscribete|anade|anadir|anadid|producto|articulo|ni idea|perdon|oferton|ofertas?|ofertaza|quedamos|quedais|quedar|llamad|llamame|llamadme|llamar|vemos|vienes?|venis)\b/;
/** Nombres de productos que contienen alguna de esas palabras. */
const NOT_CHATTY = /\bultima generacion\b|\btp[ -]?link\b|\bamazon (?=basics|echo|fire|kindle|essentials|eero|smart)|\b(?:de|para) amazon$|\bcompra (?=plegable|con ruedas|reutilizable)|\bde la compra\b|\bpara (?:el )?te\b|\bde te\b|\bte (?=verde|negro|rojo|matcha|blanco)|\bmi (?=band|smart|box|tv)|\bmulti ?canal\b/g;
/** Precios y descuentos, menos los porcentajes que hablan de la composición: «100 % algodón», «0,0 % alcohol». */
const PRICE = /(?:(?<!\p{L})(?:antes|ahora|por|de|a|solo|desde|pvpr?:?)\s+)*(?:\d+(?:[.,]\d+)*\s*(?:€|euros?\b)|€\s*\d+(?:[.,]\d+)*|-?\s*(?!(?:100|0(?:[.,]0)?)\s*%)(?<![\d.,])\d+(?:[.,]\d+)?\s*%(?:\s*(?:dto|dcto|descuento)\b\.?)?)/giu;

/** Lo que se dice antes de nombrar un producto: «Quiero esta…», «Mirad qué…», «Producto:». */
const LABEL = /^(?:producto|articulo|nombre|titulo|anade|anadir|anadid|enlace)\s*:\s*/;
const GREETING = /^(?:hola|buen[oa]s(?: (?:dias|tardes|noches))?)(?: a todos)?[\s,.!]+/;
const LEAD = /^(?:(?:yo |me )?(?:quiero|quisiera|queria|busco|necesito|compro|gustaria|interesa|recomiendo)|(?:os|te) (?:paso|dejo|recomiendo|comparto)|mirad?|anade|anadid|anadir|he visto|he encontrado) (?:(?:este|esta|estos|estas|un|una|unos|unas|el|la|los|las) )?/;
/** Ningún producto empieza así: es un trozo de frase. */
const MID_SENTENCE = /^(?:para|con|de|por|en|muy|mas|tan|y|o|si|no|ya|al?|pero|porque|como|cuando)\b(?! frost\b)/;
/** Reclamo delante del nombre: «CHOLLO Aspirador escoba…». */
const HYPE = /^(?:(?:super)?(?:chollo|chollazo|oferta|oferton|ofertaza)s?(?: del dia| flash| top)?[^a-z0-9]+)+/;
const LINKING = new Set(["de", "del", "la", "el", "los", "las", "un", "una", "para", "por", "con", "sin", "en", "y", "o", "a", "al"]);

const ENOUGH = 25;
const MAX_FROM_TEXT = 80;

/** Principio de un título de Amazon, sin la lista de ventajas que suele llevar detrás: «Marca X – Trampas 30 piezas – Sin veneno – …». */
function shortTitle(line: string): string {
  let title = "";
  for (const part of line.split(/(\s+[–—|-]\s+|[,;]\s+|\.\s+(?=\p{Lu})|\s*\()/u)) {
    if (title.trim().length >= ENOUGH) break;
    title += part;
  }
  return title.length <= MAX_FROM_TEXT ? title : title.slice(0, MAX_FROM_TEXT + 1).replace(/\s+\S*$/, "");
}

/** Quita de una línea lo que no es el nombre. `loose` si ha habido que interpretar la frase. */
function trimLine(line: string): { text: string; loose: boolean } {
  // Sin tildes ni mayúsculas mide lo mismo, así que las posiciones valen para el original.
  let text = line.normalize("NFC").replace(/#\S+/g, " ").replace(/^\s*[([][^)\]]*[)\]]/, " ").replace(/^[^\p{L}\p{N}]+/u, "").replace(/[!¡]+\s*$/, "");
  let loose = text.trim() !== line.trim() && /[!¡]/.test(line);
  const cut = (pattern: RegExp) => {
    const plain = normalize(text);
    const found = plain.length === text.length ? pattern.exec(plain) : null;
    if (found) text = text.slice(found[0].length);
    return found !== null;
  };
  cut(HYPE);
  cut(LABEL);
  loose = cut(GREETING) || loose;
  loose = cut(LEAD) || loose;
  // «Mira lo que he encontrado: Freidora…»
  const colon = text.indexOf(": ");
  if (colon > 0 && chatty(text.slice(0, colon))) return { text: text.slice(colon + 2), loose: true };
  return { text, loose };
}

const chatty = (text: string) => CHATTY.test(normalize(text).replace(NOT_CHATTY, " "));
const meaningful = (name: string) => normalize(name).split(/[^a-z0-9]+/).filter((w) => w && !LINKING.has(w)).length;

/**
 * Primera línea de un mensaje que parece el nombre de un producto. Ante la duda, null.
 * También vale para los reenviados: solo se toma el nombre corto del producto, nada de lo que escribe quien lo publicó.
 */
export function nameInText(text: string): string | null {
  for (const line of text.split(/\n+/)) {
    const clean = line.replace(/(?:https?:\/\/|\b(?:www\.|amzn\.|amzlink\.|amzlinks\.|link\.amazon|amazon\.))\S+/gi, " ").replace(PRICE, " ");
    const { text: rest, loose } = trimLine(clean.trim());
    const check = checkName(shortTitle(rest.trim()));
    if (!check.ok || chatty(check.name) || MID_SENTENCE.test(normalize(check.name))) continue;
    // Con pocas palabras, o si viene de una frase, tiene que nombrar algo conocido: «cafetera Philips» sí, «regalo para el abuelo» no.
    const enough = loose ? meaningful(check.name) >= 3 : check.name.split(" ").length >= 3;
    if (enough || guessCategory(check.name) !== "otros") return check.name;
  }
  return null;
}

/** Nombre con el que alguien contesta al bot cuando le falta el de un producto. «No lo sé» no es un nombre; «Crema para mi bebé», sí. */
export function checkAnswer(raw: string): NameCheck {
  const check = checkName(raw);
  if (!check.ok) return check;
  const isTalk = MID_SENTENCE.test(normalize(check.name)) || (chatty(check.name) && guessCategory(check.name) === "otros");
  return isTalk ? { ok: false, reason: "invalid" } : check;
}

export type NamedProduct = { ok: true; name: string | null } | { ok: false };

/** Nombre de un producto, de la dirección o del mensaje; null si ninguno vale. `ok: false` si es un tema excluido. */
export function productName(urls: string[], text: string): NamedProduct {
  const fromUrl = urls.map(nameInUrl).find((n) => n !== null);
  const check = fromUrl ? checkName(fromUrl) : null;
  if ((check && !check.ok && check.reason === "topic") || mentionsBlocked(text)) return { ok: false };
  return { ok: true, name: check?.ok ? check.name : nameInText(text) };
}

/** Nombre de un producto de otra tienda: el que da ella o, si no vale, el del mensaje. Los títulos largos se cortan como los de Amazon. */
export function offerName(title: string | null, text: string): NamedProduct {
  const check = title ? checkName(shortTitle(title)) : null;
  if ((title && mentionsBlocked(title)) || mentionsBlocked(text)) return { ok: false };
  return { ok: true, name: check?.ok ? check.name : nameInText(text) };
}

/** Dirección de una ficha con el nombre puesto igual que lo pone Amazon, para que siga el mismo camino que las demás. */
export function namedPage(asin: string, rawName: string): string {
  const check = checkAnswer(rawName);
  return `https://www.amazon.es/${check.ok ? `${encodeURIComponent(check.name.replace(/[\s/]+/g, "-"))}/` : ""}dp/${asin}`;
}

/** Lleva el ASIN, o la referencia de otra tienda, así que nunca choca con la dirección de otro producto. */
export const productSlug = (name: string | null, ref: string): string | null => name && `${slugify(name).slice(0, 60).replace(/-+$/, "")}-${ref.toLowerCase()}`;

/** Ropa, calzado y complementos. No cuenta si es para lo que sirve otra cosa: «organizador de zapatos», «plancha para camisas», «muñeca con vestido». */
const FASHION =
  /(?<!\b(?:para|con|porta|guarda|(?:perchas?|organizador(?:es)?|fundas?|bolsas?|cepillos?|cajas?|cajon|colgador(?:es)?|quitapelusas) de) )\b(?:zapatillas?(?! de freno)|zapatos?|sneakers?|shoes|deportivas|botas(?! de (?:compresion|vino))|botines|sandalias?|chanclas?|pantuflas?|mocasines|alpargatas|camisetas?|camisas?|shirt|t shirt|blusas?|polo (?:de )?(?:hombre|mujer|manga)|sudaderas?|hoodie|jersey(?:s|es)?|chaquetas?|cazadoras?|chaleco(?! (?:reflectante|salvavidas|antibalas))|abrigos?|parkas?|anorak|plumiferos?|forro polar|vaqueros?|jeans|pantalon(?:es)?|leggings?|mallas|faldas?|vestidos?|pijamas?|calcetin(?:es)?|calzoncillos?|boxers|bragas?|sujetador(?:es)?|medias|banador(?:es)?|bikinis?|cinturon(?:es)?(?! (?:de (?:seguridad|lastre|herramientas)|portaherramientas|lumbar))|gorras?|gorros?(?! de (?:ducha|bano|natacion))|bufandas?|bolsos?|bandolera|billeteras?|gafas de sol)\b/g;

/** Palabras que deciden la categoría. Gana la que tenga más; con empate, la primera. */
const CATEGORY_WORDS: [CategoryId, RegExp][] = [
  // La primera, para que la ropa infantil no acabe entre los juguetes.
  ["moda", FASHION],
  ["ninos-familia", /\b(?:bebes?|ninos?|ninas?|infantil(?:es)?|juguetes?|lego|playmobil|puzzles?|munecas?|peluches?|panales|biberon(?:es)?|chupetes?|carrito de bebe|juego de mesa|play doh|plastilinas?|hot wheels|barbie|juegos? de construccion|juegos? de cartas|triciclos?|disfraz(?:es)?|monopoly|parchis|escolar(?:es)?|patinete infantil|trona|cunas?|cochecito|silla de (?:coche|paseo)|teledirigid[oa]s?|rotuladores lavables|ceras lavables|crayola|nenuco|pinypon|nerf|funko|sonajeros?|mordedor(?:es)?|vigilabebes|orinal|andador|bebe toallitas|toallitas (?:de |para )?bebe|cuentos?|play mat|correpasillos|peppa|patrulla canina|disney|pokemon|marioneta|bloques magneticos|sin pedales|cartas mattel|tren de madera|brio)\b/g],
  ["cocina", /\b(?:cocina|sarten(?:es)?|ollas?|cafeteras?|cafe|batidoras?|freidoras?|horno|cuchillos?|vajillas?|platos|vasos?|tazas?|botellas?|termos?|tuppers?|fiambreras?|microondas|tostadoras?|hervidor|molde|bascula de cocina|mandolinas?|embutidos|picadoras?|ralladores?|sandwicheras?|cubiertos|tabla de (?:cortar|descongelacion)|especias|delantal(?:es)?|bateria de cocina|bascula (?:digital )?de alimentos|robot de cocina|aceiteras?|wok|exprimidor(?:es)?|escurridor(?:es)?|escurreplatos|cuberteria|licuadoras?|panificadora|bandejas?|fuente de cristal|pyrex|nespresso|dolce gusto|paellas?|paellera|abrelatas|abridor(?:es)?|sacacorchos|envasadora|copas?|plancha de asar|grill|barbacoa|afilador(?:es)?|cazos?|cacerolas?|cazuelas?|sartenes|arroceras?|espatulas?|cucharones|cucharas?|tenedores|jarras?|cantimploras?|tetera|yogurtera|heladera|gofrera|amasadora|vitroceramica|induccion|portavelas de cocina|especieros?|rallador|pelador(?:es)?|moldes|tazones?|cuencos?|ensaladera|manteles?|cafetera italiana|molinillo|hervidores|tarros?|hermetic[oa]s?|maquina de (?:hacer )?pasta|bol(?:es)?|colador(?:es)?|dispensador de agua|machacador|prensa ?ajos|comal(?:es)?|antiadherentes?)\b/g],
  ["alimentacion", /\b(?:cervezas?|lager|weissbier|cerveza (?:de )?trigo|sin alcohol|vinos? (?:tinto|blanco|rosado|espumoso)|cava|ginebra|whisk(?:y|ey)|vermut|licor(?:es)?|refrescos?|zumos?|infusion(?:es)?|cafe (?:en grano|molido|soluble)|arabica|tueste|chocolates?|bombones|turron(?:es)?|galletas?|snacks?|frutos secos|almendras|nueces|pistachos|cereales|muesli|granola|miel|aceite de oliva|virgen extra|jamon|conservas?|legumbres|arroz|especias molidas|suplementos?|complementos? alimenticios?|multivitaminicos?|vitaminas? (?:d3?|b12|k2)|silicio|lactasa|probioticos?|omega 3|creatina|whey|proteina (?:de suero|en polvo|aislada|vegana)|barritas?|geles energeticos|gel energetico|energy gel|electrolitos|melatonina|colageno (?:hidrolizado|bebible|marino|en polvo|con magnesio)|citrato de magnesio|magnesium|magnesio|comprimidos|colageno total|arkoflex|nad)\b/g],
  ["belleza", /\b(?:maquillaje|serum|crema facial|crema hidratante|labial(?:es)?|pintalabios|rimel|perfumes?|colonias?|esmalte|mascarilla facial|protector solar|contorno de ojos|(?<!depiladora |afeitadora )facial(?:es)?|cream|crema de manos|hidratantes?|mascarilla(?! (?:ffp2|quirurgica|higienica|capilar))|vinyl ink|sombras? de ojos|mascara de pestanas|pestanas|base de maquillaje|agua micelar|antiarrugas|antiedad|brochas|pintaunas|esmaltes|corporal|barra de labios|labios|corrector|colorete|iluminador|limpiador facial|cerave|acido hialuronico|retinol|vitamina c serum|tonico facial|exfoliante|contorno|manicura|perfume|bronceador|autobronceador|desmaquillante|la roche posay|crema nivea|manos y unas|unas|makeup|nyx|maybelline|crema (?:de )?(?:dia|noche)|parches de colageno|colageno facial)\b/g],
  ["cuidado-personal", /\b(?:champu|gel de ducha|desodorantes?|cepillo de dientes|dental(?:es)?|dentifrico|afeitadoras?|afeitar|depiladoras?|cortapelos|secador de pelo|plancha de pelo|irrigador|compresas|tampones|masajeador(?:es)?|cuero cabelludo|cabello|capilar(?:es)?|recortadoras?|oneblade|oral b|cepillo electrico(?! (?:de limpieza|limpiador))|maquinillas?|dientes|colutorio|enjuague bucal|cortar el pelo|corta ?barbas|barbero|secador(?! de (?:ropa|manos))|bascula de bano|bascula (?:grasa|corporal)|cuchillas|gillette|champus|acondicionador|rizador|alisador|pistola de masaje|masajes?|presoterapia|botas de compresion|retenedor(?:es)?|rizos|ghd|imetec|bellissima|moroccanoil|cera depilatoria|epilador|jabon de manos|gel de bano|compresa|copa menstrual|colgate|blanqueador dental|sensodyne|oral-b|listerine|depilacion|preservativos?|condones)\b/g],
  ["basicos-casa", /\b(?:detergentes?|suavizantes?|lavavajillas|papel higienico|papel de cocina|lejia|bolsas de basura|pilas|limpiahogar|capsulas de lavadora|quitamanchas|toallitas|dodot|ariel|fairy|servilletas|ambientador(?:es)?|rollos? de (?:papel|cocina)|lavados|finish|estropajos?|insecticidas?|cucarachas|mosquitos|hormigas|antipolillas|bolsas de (?:congelacion|basura)|papel de (?:aluminio|horno)|film transparente|limpiasuelos|limpiador friegasuelos|friegasuelos (?:liquido|perfumado|concentrado)|desatascador|desengrasante|multiusos|amoniaco|recambios? (?:de )?(?:mopa|fregona)|percarbonato|skip|vileda recambio|somat|calgon|kh 7|fregasuelos|guantes (?:de )?(?:nitrilo|latex|desechables|fregar)|bayetas?(?: de microfibra)?|inodoros?|panuelos|kleenex)\b/g],
  ["limpieza-hogar", /\b(?:aspirador(?:a|as|es)?|cepillos? (?:\w+ )?de limpieza|fregonas?|escobas?|mopas?|plancha de vapor|almohadas?|sabanas|edredon(?:es)?|mantas?|toallas?|lamparas?|cortinas?|alfombras?|organizador(?:es)?|perchas?|estanterias?|humidificador|ventilador(?:es)?|calefactor(?:es)?|herramientas?|taladro|microfibra|plumeros?|cepillos para juntas|limpiacristales|limpiador(?:es)?|cubo|tendederos?|quitapelusas|roomba|vaporeta|colchon(?:es)?|topper|fundas? (?:nordica|de almohada|de sofa|de colchon|de cojin)s?|nordicos?|cojin(?:es)?|deshumidificador(?:es)?|purificador(?:es)?|zapateros?|cajas? de almacenaje|almacenaje|tiras? led|bombillas?|luces led|guirnalda|destornilladores?|atornillador|llaves allen|alicates|martillo|caja de herramientas|sillas? (?:ergonomicas? )?(?:de )?(?:escritorio|oficina)|sillas? ergonomicas?|sillas? plegables?|mesas?|mesita|escritorio|radiador(?:es)?|estufa|felpudos?|espejos?|cubo de basura|papelera|protector de colchon|tabla de planchar|plancha de ropa|plancha vertical|centro de planchado|sofa|cama|canape|armarios?|cestos?|cestas?|persianas?|estores?|cuadros?|jarron(?:es)?|velas?|albornoz|alfombrilla de bano|cortina de ducha|escaleras?|burlete|cinta adhesiva|candados?|manta sofa|robot (?:aspirador y )?friegasuelos|aire acondicionado|reloj de pared|arbol de navidad|adornos|marco de fotos(?! digital)|cajoneras?|colgador(?:es)?|percheros?|difusor(?:es)?|llaves? inglesas?)\b/g],
  ["tecnologia", /\b(?:auriculares|cargador(?:es)?|cables?|usb|bluetooth|wifi|moviles|movil|smartphones?|iphone|samsung|xiaomi|tablets?|(?<!(?:acondicionado|irrigador|irrigador bucal|electrica|ventilador|aspirador) )portatil(?:es)?|ordenador(?:es)?|monitor(?:es)?|teclados?|raton|altavoz|altavoces|televisor(?:es)?|smart tv|camaras?|smartwatch|powerbank|ssd|disco duro|memoria|videojuegos?|consolas?|nintendo|playstation|xbox|mando|bateria externa|mah|fire tv|chromecast|proyector(?:es)?|router|impresoras?|laserjet|deskjet|officejet|traductor(?:es)?|webcam|microfonos?|kindle|echo dot|reloj inteligente|enchufes? inteligentes?|bombillas? inteligentes?|arrancador(?:es)?|cascos (?:inalambricos|bluetooth|gaming)|auricular|airpods|earbuds|apple watch|ipad|macbook|protector(?:es)? de pantalla|raton inalambrico|alfombrilla (?:de |para )?raton|gaming|regletas?|tarjetas? (?:de )?(?:memoria|sd|microsd)|microsd|pulsera de actividad|smartband|band|barra de sonido|soporte (?:de |para )?(?:movil|tablet|portatil)|ps5|ps4|dualsense|alexa|echo|repetidor(?:es)?|amplificador wifi|vigilancia|television(?:es)?|televisores|hub|airtag|localizador(?:es)?|gps|hdmi|inalambricos? bluetooth|lector de libros|ebook|pantalla|drones?|dron|dashcam|pendrive|memoria usb|google pixel|oneplus|realme|powerbanks?|magsafe|lightning|garmin|fitbit|gopro|estabilizador|tripode|walkie talkies?|tp link|logitech|anker|soundcore|jbl|sony|bose|marco (?:de fotos )?digital|tableta|base de carga|estacion de carga|router wifi|switch|mini pc|chromebook)\b/g],
];

/** Mascotas, deporte, coche, jardín… no tienen sección: una palabra suelta («cama», «mochila») los llevaría a otra. */
const PETS = /\b(?:perros?|gatos?|mascotas?|acuario)\b/;
const NO_CATEGORY = /\b(?:jardin|cesped|senderismo|camping|yoga|gimnasio|mancuernas?|bicicletas?|ciclismo|moto|futbol|padel|running|saco de dormir|neumaticos?|(?:para|del?) (?:el )?coche(?! grupo))\b/;
/** Lo que es del coche o de deporte, pero también de una sección. */
const STILL_CATEGORY = /\b(?:silla de coche|sin pedales|soporte|cargador|dashcam|camaras?|auricular(?:es)?|movil|aspirador(?:a|es)?|bluetooth)\b/;

export function guessCategory(name: string): CategoryId {
  const plain = normalize(name);
  // «Zapatillas de running» y «botas de fútbol» son moda; «abrigo para perro», no.
  if ((PETS.test(plain) || (NO_CATEGORY.test(plain) && plain.search(FASHION) < 0)) && !STILL_CATEGORY.test(plain)) return "otros";
  let best: { id: CategoryId; hits: number } = { id: "otros", hits: 0 };
  for (const [id, words] of CATEGORY_WORDS) {
    const hits = plain.match(words)?.length ?? 0;
    if (hits > best.hits) best = { id, hits };
  }
  return best.id;
}

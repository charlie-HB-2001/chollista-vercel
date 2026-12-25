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
  "sexo", "sexual(?:es)?", "eroticos?", "eroticas?", "porno\\w*", "vibrador(?:es)?", "consolador(?:es)?", "dildos?", "satisfyer", "bdsm", "lubricante intimo", "masturbador(?:es)?",
  // Tabaco y drogas
  "tabaco", "cigarrillos?", "cigarros?", "vaper?s?", "vapeador(?:es)?", "cachimbas?", "shishas?", "marihuana", "cannabis", "cbd", "grinder",
  // Armas
  "escopetas?", "rifles?", "municion(?:es)?", "airsoft", "balines", "ballestas?", "navajas?", "machetes?", "puno americano", "spray (?:de )?(?:pimienta|defensa)", "taser",
  // Insultos y odio
  "put[ao]s?", "gilipollas", "cabron(?:es|a|as)?", "maric(?:on|ones|a|as)", "mierdas?", "nazis?", "hitler", "pollas?",
];
const blocked = new RegExp(`(?<![a-z0-9])(?:${BLOCKED.join("|")})(?![a-z0-9])`);

const mentionsBlocked = (text: string) => blocked.test(normalize(text.replace(/https?:\/\/\S+/g, " ")));

/** Sin datos de Amazon no se puede afirmar nada sobre el precio. */
const PRICE_CLAIM = /€|%|(?<![a-z0-9])(?:euros?|gratis|ofertas?|ofertones|descuentos?|chollos?|chollazos?|rebajad[oa]s?|rebajas?|barat[oa]s?|cupon(?:es)?)(?![a-z0-9])/;
const CONTACT = /@|(?:\d[\s.-]?){9,}|\b[a-z0-9-]+\.(?:com|es|net|org|io|me|info|shop|store|online|ly)\b/;

export type NameCheck = { ok: true; name: string } | { ok: false; reason: "invalid" | "topic" };

/** Deja el nombre listo para publicar, o dice por qué no vale. */
export function checkName(raw: string): NameCheck {
  const name = raw
    .replace(/[\p{C}\p{Z}\s]+/gu, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{20E3}<>«»"*_`|]/gu, "")
    .replace(/ {2,}/g, " ")
    .replace(/^[\s.,:;-]+|[\s.,:;-]+$/g, "");
  const plain = normalize(name);
  if (blocked.test(plain)) return { ok: false, reason: "topic" };
  const words = plain.split(/[^a-z0-9]+/).filter((w) => /[a-z]{2}/.test(w));
  const bad = name.length < MIN_NAME || name.length > MAX_NAME || words.length < 2 || /[?¿!¡]/.test(name) || hasLink(name) || CONTACT.test(plain) || PRICE_CLAIM.test(plain.replace(/\b100 ?%/g, ""));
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
const CHATTY = /\b(?:quiero|quisiera|queria|busco|necesito|alguien|alguno|hola|buen[oa]s|gracias|saludos?|abrazos?|feliz|felices|mirad?|miren|vistazo|esto|esta|este|estos|estas|eso|que|me|os|nos|te|se|yo|tu|mi|mis|lo|nuestr[oa]s?|todos|he|ha|hay|es|son|era|tengo|tiene|teneis|tienes?|uso|usado|encanta|gusta|mola|ideal|genial|perfect[oa]|pasada|locura|compro|comprar|compra|comprado|regalado|regalar|corred?|corre|vuela|vuelan|aprovecha|recomienda|recomendais|recomiendo|recomendable|opinais|opiniones|estrellas|enlace|link|aqui|amazon|precio|calidad precio|minimo|historico|hoy|ayer|ahora|publicidad|publi|disponible|envio|vendido|codigo|tramitar|resenas?|valoracion(?:es)?|ultimas?|bajada|bajon|brutal|increible|ventas|canal|grupo|unete|suscribete|anade|anadir|anadid|producto|articulo)\b/;
/** Nombres de productos que contienen alguna de esas palabras. */
const NOT_CHATTY = /\btp[ -]?link\b|\bamazon (?=basics|echo|fire|kindle|essentials|eero|smart)|\b(?:de|para) amazon$|\bcompra (?=plegable|con ruedas|reutilizable)|\bde la compra\b|\bpara (?:el )?te\b|\bde te\b|\bte (?=verde|negro|rojo|matcha|blanco)|\bmi (?=band|smart|box|tv)|\bmulti ?canal\b/g;
/** «100 %» habla de la composición, no de un descuento. */
const PRICE = /(?:(?<!\p{L})(?:antes|ahora|por|de|a|solo|desde|pvpr?:?)\s+)*(?:\d+(?:[.,]\d+)*\s*(?:€|euros?\b)|€\s*\d+(?:[.,]\d+)*|-?\s*(?!100\s*%)\b\d+\s*%(?:\s*(?:dto|dcto|descuento)\b\.?)?)/giu;

/** Lo que se dice antes de nombrar un producto: «Quiero esta…», «Mirad qué…», «Producto:». */
const LABEL = /^(?:producto|articulo|nombre|titulo|anade|anadir|anadid|enlace)\s*:\s*/;
const GREETING = /^(?:hola|buen[oa]s(?: (?:dias|tardes|noches))?)(?: a todos)?[\s,.!]+/;
const LEAD = /^(?:(?:yo |me )?(?:quiero|quisiera|queria|busco|necesito|compro|gustaria|interesa|recomiendo)|(?:os|te) (?:paso|dejo|recomiendo|comparto)|mirad?|anade|anadid|anadir|he visto|he encontrado) (?:(?:este|esta|estos|estas|un|una|unos|unas|el|la|los|las) )?/;
/** Ningún producto empieza así: es un trozo de frase. */
const MID_SENTENCE = /^(?:para|con|de|por|en|muy|mas|tan|y|o|si|no|ya|al?|pero|porque|como|cuando)\b/;
const LINKING = new Set(["de", "del", "la", "el", "los", "las", "un", "una", "para", "por", "con", "sin", "en", "y", "o", "a", "al"]);

const ENOUGH = 25;
const MAX_FROM_TEXT = 80;

/** Principio de un título de Amazon, sin la lista de ventajas que suele llevar detrás: «Marca X – Trampas 30 piezas – Sin veneno – …». */
function shortTitle(line: string): string {
  let title = "";
  for (const part of line.split(/(\s+[–—|-]\s+|[,;]\s+|\s*\()/)) {
    if (title.trim().length >= ENOUGH) break;
    title += part;
  }
  return title.length <= MAX_FROM_TEXT ? title : title.slice(0, MAX_FROM_TEXT + 1).replace(/\s+\S*$/, "");
}

/** Quita de una línea lo que no es el nombre. `loose` si ha habido que interpretar la frase. */
function trimLine(line: string): { text: string; loose: boolean } {
  // Sin tildes ni mayúsculas mide lo mismo, así que las posiciones valen para el original.
  let text = line.normalize("NFC").replace(/#\S+/g, " ").replace(/^[^\p{L}\p{N}]+/u, "").replace(/[!¡]+\s*$/, "");
  let loose = text.trim() !== line.trim() && /[!¡]/.test(line);
  const cut = (pattern: RegExp) => {
    const plain = normalize(text);
    const found = plain.length === text.length ? pattern.exec(plain) : null;
    if (found) text = text.slice(found[0].length);
    return found !== null;
  };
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

export type NamedProduct = { ok: true; name: string | null } | { ok: false };

/** Nombre de un producto, de la dirección o del mensaje; null si ninguno vale. `ok: false` si es un tema excluido. */
export function productName(urls: string[], text: string): NamedProduct {
  const fromUrl = urls.map(nameInUrl).find((n) => n !== null);
  const check = fromUrl ? checkName(fromUrl) : null;
  if ((check && !check.ok && check.reason === "topic") || mentionsBlocked(text)) return { ok: false };
  return { ok: true, name: check?.ok ? check.name : nameInText(text) };
}

/** Dirección de una ficha con el nombre puesto igual que lo pone Amazon, para que siga el mismo camino que las demás. */
export function namedPage(asin: string, rawName: string): string {
  const check = checkName(rawName);
  return `https://www.amazon.es/${check.ok ? `${encodeURIComponent(check.name.replace(/[\s/]+/g, "-"))}/` : ""}dp/${asin}`;
}

/** Lleva el ASIN, así que nunca choca con la dirección de otro producto. */
export const productSlug = (name: string | null, asin: string): string | null => name && `${slugify(name).slice(0, 60).replace(/-+$/, "")}-${asin.toLowerCase()}`;

/** Palabras que deciden la categoría. Gana la que tenga más; con empate, la primera. */
const CATEGORY_WORDS: [CategoryId, RegExp][] = [
  ["ninos-familia", /\b(?:bebes?|ninos?|ninas?|infantil(?:es)?|juguetes?|lego|playmobil|puzzles?|munecas?|peluches?|panales|biberon(?:es)?|chupetes?|carrito de bebe|juego de mesa|play doh|plastilinas?|hot wheels|barbie|juegos? de construccion|juegos? de cartas|triciclos?|disfraz(?:es)?)\b/g],
  ["cocina", /\b(?:cocina|sarten(?:es)?|ollas?|cafeteras?|cafe|batidoras?|freidoras?|horno|cuchillos?|vajillas?|platos|vasos?|tazas?|botellas?|termos?|tuppers?|fiambreras?|microondas|tostadoras?|hervidor|molde|bascula de cocina|mandolinas?|embutidos|picadoras?|ralladores?|sandwicheras?|cubiertos|tabla de (?:cortar|descongelacion)|especias|delantal(?:es)?)\b/g],
  ["belleza", /\b(?:maquillaje|serum|crema facial|crema hidratante|labial(?:es)?|pintalabios|rimel|perfumes?|colonias?|esmalte|mascarilla facial|protector solar|contorno de ojos|(?<!depiladora |afeitadora )facial(?:es)?|cream|crema de manos|hidratantes?|mascarilla(?! (?:ffp2|quirurgica|higienica|capilar))|vinyl ink)\b/g],
  ["cuidado-personal", /\b(?:champu|gel de ducha|desodorantes?|cepillo de dientes|dental(?:es)?|dentifrico|afeitadoras?|afeitar|depiladoras?|cortapelos|secador de pelo|plancha de pelo|irrigador|compresas|tampones|masajeador(?:es)?|cuero cabelludo|cabello|capilar(?:es)?|recortadoras?|oneblade|oral b|cepillo electrico(?! (?:de limpieza|limpiador))|maquinillas?)\b/g],
  ["basicos-casa", /\b(?:detergentes?|suavizantes?|lavavajillas|papel higienico|papel de cocina|lejia|bolsas de basura|pilas|limpiahogar|capsulas de lavadora|quitamanchas|toallitas|dodot|ariel|fairy|servilletas|ambientador(?:es)?)\b/g],
  ["limpieza-hogar", /\b(?:aspirador(?:a|as|es)?|cepillos? (?:\w+ )?de limpieza|fregonas?|escobas?|mopas?|plancha de vapor|almohadas?|sabanas|edredon(?:es)?|mantas?|toallas?|lamparas?|cortinas?|alfombras?|organizador(?:es)?|perchas?|estanterias?|humidificador|ventilador(?:es)?|calefactor(?:es)?|herramientas?|taladro|microfibra|plumeros?|cepillos para juntas|limpiacristales|limpiador(?:es)?|cubo|tendederos?|quitapelusas)\b/g],
  ["tecnologia", /\b(?:auriculares|cargador(?:es)?|cables?|usb|bluetooth|wifi|moviles|movil|smartphones?|iphone|samsung|xiaomi|tablets?|portatil(?:es)?|ordenador(?:es)?|monitor(?:es)?|teclados?|raton|altavoz|altavoces|televisor(?:es)?|smart tv|camaras?|smartwatch|powerbank|ssd|disco duro|memoria|videojuegos?|consolas?|nintendo|playstation|xbox|mando|bateria externa|mah|fire tv|chromecast|proyector(?:es)?|router|impresoras?|webcam|microfonos?|kindle|echo dot|reloj inteligente|enchufes? inteligentes?|bombillas? inteligentes?|arrancador(?:es)?)\b/g],
];

export function guessCategory(name: string): CategoryId {
  const plain = normalize(name);
  let best: { id: CategoryId; hits: number } = { id: "otros", hits: 0 };
  for (const [id, words] of CATEGORY_WORDS) {
    const hits = plain.match(words)?.length ?? 0;
    if (hits > best.hits) best = { id, hits };
  }
  return best.id;
}

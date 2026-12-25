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
  const bad = name.length < MIN_NAME || name.length > MAX_NAME || words.length < 2 || /[?¿!¡]/.test(name) || hasLink(name) || CONTACT.test(plain) || PRICE_CLAIM.test(plain);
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
const CHATTY = /\b(?:quiero|quisiera|queria|busco|necesito|alguien|alguno|hola|buenas|gracias|mirad?|miren|esto|esta|este|estos|estas|eso|me|os|nos|te|se|yo|tu|he|ha|hay|es|son|tengo|tienes?|compro|comprar|compra|comprado|corred?|corre|vuela|vuelan|aprovecha|recomienda|recomendais|recomiendo|opinais|enlace|link|aqui|amazon|precio|minimo|historico|hoy|ahora|publicidad|publi|disponible|envio|resenas?|valoraciones|ultimas?|bajada|bajon|brutal|increible|ventas|canal|unete|suscribete)\b/;
const PRICE = /(?:(?<!\p{L})(?:antes|ahora|por|de|a|solo|desde)\s+)*(?:\d+(?:[.,]\d+)*\s*(?:€|euros?\b)|€\s*\d+(?:[.,]\d+)*|-?\s*\d+\s*%)/giu;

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

/**
 * Primera línea de un mensaje que parece el nombre de un producto. Ante la duda, null.
 * También vale para los reenviados: solo se toma el nombre corto del producto, nada de lo que escribe quien lo publicó.
 */
export function nameInText(text: string): string | null {
  for (const line of text.split(/\n+/)) {
    const clean = line.replace(/(?:https?:\/\/|\b(?:www\.|amzn\.|amzlink\.|amzlinks\.|link\.amazon|amazon\.))\S+/gi, " ").replace(PRICE, " ");
    const check = checkName(shortTitle(clean.trim()));
    if (check.ok && !CHATTY.test(normalize(check.name)) && check.name.split(" ").length >= 3) return check.name;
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

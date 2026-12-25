/**
 * Filtros automáticos del grupo de Telegram: sustituyen a la revisión de una persona.
 * Son funciones puras, sin red ni base de datos. Las reglas se explican en docs/GRUPO.md.
 */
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

/** Palabras que deciden la categoría. Gana la que tenga más; con empate, la primera. */
const CATEGORY_WORDS: [CategoryId, RegExp][] = [
  ["ninos-familia", /\b(?:bebes?|ninos?|ninas?|infantil(?:es)?|juguetes?|lego|playmobil|puzzles?|munecas?|peluches?|panales|biberon(?:es)?|chupetes?|carrito de bebe|juego de mesa)\b/g],
  ["cocina", /\b(?:cocina|sarten(?:es)?|ollas?|cafeteras?|cafe|batidoras?|freidoras?|horno|cuchillos?|vajillas?|platos|vasos?|tazas?|botellas?|termos?|tuppers?|fiambreras?|microondas|tostadoras?|hervidor|molde|bascula de cocina)\b/g],
  ["belleza", /\b(?:maquillaje|serum|crema facial|crema hidratante|labial(?:es)?|pintalabios|rimel|perfumes?|colonias?|esmalte|mascarilla facial|protector solar|contorno de ojos)\b/g],
  ["cuidado-personal", /\b(?:champu|gel de ducha|desodorantes?|cepillo de dientes|dental(?:es)?|dentifrico|afeitadoras?|afeitar|depiladoras?|cortapelos|secador de pelo|plancha de pelo|irrigador|compresas|tampones)\b/g],
  ["basicos-casa", /\b(?:detergentes?|suavizantes?|lavavajillas|papel higienico|papel de cocina|lejia|bolsas de basura|pilas|limpiahogar|capsulas de lavadora|quitamanchas)\b/g],
  ["limpieza-hogar", /\b(?:aspiradoras?|robot aspirador|fregonas?|escobas?|mopas?|plancha de vapor|almohadas?|sabanas|edredon(?:es)?|mantas?|toallas?|lamparas?|cortinas?|alfombras?|organizador(?:es)?|perchas?|estanterias?|humidificador|ventilador(?:es)?|calefactor(?:es)?|herramientas?|taladro)\b/g],
  ["tecnologia", /\b(?:auriculares|cargador(?:es)?|cables?|usb|bluetooth|wifi|moviles|movil|smartphones?|iphone|samsung|xiaomi|tablets?|portatil(?:es)?|ordenador(?:es)?|monitor(?:es)?|teclados?|raton|altavoz|altavoces|televisor(?:es)?|smart tv|camaras?|smartwatch|powerbank|ssd|disco duro|memoria|videojuegos?|consolas?|nintendo|playstation|xbox|mando)\b/g],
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

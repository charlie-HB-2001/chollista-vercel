import type { GuideSource } from "./guides";

/**
 * Descripción propia para lo que publica el bot, que llega solo con el nombre. Reglas en docs/GUIAS.md.
 *
 * Los datos del producto llevan su fuente. Si no se sabe el modelo exacto no se dice nada de él:
 * el texto explica qué mirar antes de pedirlo. Con más datos, mejor un perfil (product-profiles.ts).
 */
export interface ProductNote {
  /** El nombre con el que llegó. Si en el panel se cambia, manda el del panel. */
  from: string;
  /** Nombre corregido, cuando el que llegó está mal escrito o le falta el modelo. */
  name?: string;
  text: string;
  /** Texto que llegó con el mensaje y al que sustituye. Sin él, solo se sustituye el automático. */
  replaces?: string;
  sources?: GuideSource[];
}

/** Por ASIN, como los perfiles. */
export const productNotes: Record<string, ProductNote> = {
  B000KKLXDS: {
    from: "Bolso Bandolera Eastpack",
    name: "Bandolera Eastpak The One",
    text: "Bandolera pequeña, de 2,5 litros y 21 × 16 × 5,5 cm: para lo justo, como móvil, cartera y llaves. Compara esas medidas con lo que quieras llevar.",
    sources: [{ publisher: "Eastpak", title: "The One", url: "https://eu.eastpak.com/en-ie/products/the-one-ek000045u59" }],
  },
  B0BNNFYSYP: {
    from: "Zapatillas Puma Smash 3.0 L",
    text: "Zapatillas de calle con cordones y suela de goma. La parte de fuera mezcla piel y sintético. Mira si la talla es de adulto o de niño.",
    sources: [{ publisher: "PUMA", title: "Smash 3.0 L", url: "https://eu.puma.com/es/es/pd/zapatillas-smash-3.0-l/390987" }],
  },
  B0FTMMBG6S: {
    from: "Zapatillas Puma X-RAY 4",
    text: "Zapatillas de calle con cordones, de material sintético y tela, con suela de goma. No son de piel.",
    sources: [{ publisher: "PUMA", title: "X-Ray 4", url: "https://eu.puma.com/pt/en/pd/x-ray-4-sneakers-unisex/404747" }],
  },
  B0CQLRSWG3: {
    from: "Zapatillas Munich Gresca",
    text: "Zapatillas de fútbol sala, para parqué y pistas exteriores. La suela es de caucho y EVA. Los materiales de fuera cambian según el color.",
    sources: [
      { publisher: "Munich", title: "Gresca 05", url: "https://www.munichsports.com/munich-gresca-3000605-en" },
      { publisher: "Munich", title: "Gresca 13", url: "https://www.munichsports.com/munich-gresca-3000613-en" },
    ],
  },
  B0F3NHFZCZ: {
    from: "Adidas Hombre Entrada26 Graphic Jersey Shirt",
    name: "Camiseta Adidas Entrada26 Graphic",
    text: "Camiseta de deporte de secado rápido y corte entallado. Si te gusta la ropa holgada, compara las medidas antes de elegir talla.",
    sources: [{ publisher: "adidas", title: "Camiseta estampada Entrada26", url: "https://www.adidas.es/ent26-gfx-jsy/KB3977.html" }],
  },
  B0H5X7JQD1: {
    from: "Zapatillas Brooks Revel",
    text: "Zapatillas para correr por asfalto. Brooks ha sacado varias versiones de las Revel: mira el número antes de comparar precios.",
    sources: [{ publisher: "Brooks", title: "Revel 8", url: "https://www.brooksrunning.com/es_es/hombre/zapatillas-running-asfalto/revel-8/110468.html" }],
  },
  B0HXQVC4HF: {
    from: "Patagonia Retro - Chaleco de forro polar para hombre",
    replaces: "Forro polar Polartec cepillado en ambos lados de poliéster 100 % reciclado, perfecto para finace bros de Helvetia",
    text: "Chaleco de forro polar para hombre. Patagonia vende varios con nombres parecidos, como Retro Pile y Classic Retro-X: confirma cuál es.",
  },
  B08DV88GCR: {
    from: "Lee Legendary Jeans Worn Hombre",
    name: "Vaqueros Lee Legendary para hombre",
    text: "Lee vende los Legendary en varios cortes. Confirma cuál es y elige la talla por cintura y largo, los dos números de la etiqueta (W y L).",
  },
  B0F445V1QX: {
    from: "Chaqueta Bomber Jack&Jones",
    name: "Chaqueta bomber Jack & Jones",
    text: "Una bomber es corta y se ajusta en la cintura. Mira en la etiqueta si va acolchada: de eso depende que sirva para el invierno.",
  },
  B0FWKGN76J: {
    from: "Cinturón De Cuero Marrón JACK & JONES",
    name: "Cinturón de cuero marrón Jack & Jones",
    text: "Para acertar con la talla, mide uno que ya uses: desde donde empieza la hebilla hasta el agujero en el que lo abrochas.",
  },
  B09DV311WW: {
    from: "Cinturón Tommy Hilfiger",
    text: "La talla de un cinturón no es la del pantalón en todas las marcas. Mira la tabla y si es de cuero, de tela o de sintético.",
  },
  B074P4CB78: {
    from: "Calcetines Tommy Hilfiger",
    text: "Mira cuántos pares trae el paquete y divide el precio entre ellos. Las tallas agrupan varios números de pie.",
  },
  B0F4KFZVFQ: {
    from: "Vaqueros Tommy Hilfiger",
    text: "La talla lleva dos números: cintura y largo. Comprueba también el corte y cuánto elastano tiene: con más, cede más.",
  },
  B06XT738V6: {
    from: "Vaqueros Only Mujer",
    name: "Vaqueros Only para mujer",
    text: "Fíjate en el tiro, alto o bajo, y en el largo de pierna, que se elige aparte de la talla. Son lo que más cambia cómo quedan.",
  },
  B0D2R59LV4: {
    from: "Pantalones Puma",
    text: "Antes de elegir, mira si el bajo lleva puño o va recto, si los bolsillos tienen cremallera y si la tela es fina o afelpada.",
  },
  B0G4WN9GD9: {
    from: "Camiseta Levi'S",
    name: "Camiseta Levi's",
    text: "Compara el ancho y el largo con los de una camiseta que te quede bien. Si es toda de algodón, puede encoger algo al lavarla.",
  },
  B0F843XB69: {
    from: "Gorra Ferrari",
    text: "Mira si se ajusta por detrás o va por tallas, y si quien la vende dice que es un producto oficial de la marca.",
  },
  B0DYL868JG: {
    from: "Zapatillas Nike",
    text: "El nombre no dice el modelo. Búscalo en la ficha y comprueba si son para correr o de calle: no sirven para lo mismo.",
  },
  B0FBGFCVYH: {
    from: "Zapatillas Reebok Brrse",
    text: "Comprueba en la ficha el modelo completo, el material de fuera y para qué uso son. Compara la talla en centímetros, no solo el número.",
  },
  B0GF2VJH7Q: {
    from: "Zapatillas Calvin Klein",
    text: "Hay dos zapatillas de la marca en esta lista: abre la ficha para ver cuál es. Mira si son de piel o de sintético y cómo tallan.",
  },
  B0FDFCCDC4: {
    from: "Zapatillas Calvin Klein",
    text: "Es una ficha distinta de la otra Calvin Klein de la lista. Mira en Amazon el modelo, el color, el material y si son de hombre o de mujer.",
  },
  B0G95D6DBT: {
    from: "Zapatillas Geox Niñas",
    name: "Zapatillas Geox para niña",
    text: "Mide el pie antes de elegir la talla y deja algo de sitio para que crezca. Mira también si cierran con velcro o con cordones.",
  },
  B0D89KLT6Y: {
    from: "Zapatillas Invierno Pantuflas Confortables Antideslizante",
    name: "Zapatillas de casa de invierno antideslizantes",
    text: "Para estar en casa. Mira si el talón va cerrado, que sujeta mejor, y si se pueden meter en la lavadora.",
  },
};

/** Palabras con las que se anuncia un chollo en el grupo y que no son parte del nombre. */
const SHOUT = /^(?:cholla(?:co|zo)|chollito|cuponaco|ofert[oó]n)\s+(?=\S)/i;

/** Descripción que pone la base de datos a lo que llega de Telegram (migración 0007). En las tarjetas ya lo dice la etiqueta. */
export const automaticText = /^(Lo ha propuesto una persona de nuestro grupo|Lo hemos visto en un canal) de Telegram/;

/** Nombre y descripción de algo que ha publicado el bot. Lo que se haya escrito en el panel no se toca. */
export function withNote<T extends { asin: string | null; name: string; description: string }>(p: T): T {
  const note = p.asin && Object.hasOwn(productNotes, p.asin) ? productNotes[p.asin] : null;
  const known = note && note.from === p.name;
  const own = note && (automaticText.test(p.description) || p.description === note.replaces);
  return { ...p, name: known ? (note.name ?? p.name) : p.name.replace(SHOUT, ""), description: own ? note.text : p.description };
}

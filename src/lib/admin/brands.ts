/** Marca que se reconoce en el nombre de un producto. En el panel es una propuesta que confirma una persona; en lo que llega de Telegram se enseña sola. */
import { normalize } from "../format";

/** Marcas frecuentes en Amazon España. */
const COMMON_BRANDS = `Adidas|Amazon Basics|Anker|Apple|Arcos|Ariel|ASUS|Avent|BaByliss|Barbie|Beko|Beurer|Bialetti|Black+Decker|Bosch|Braun|Brita|Brother|Canon|Casio|Cecotec|CeraVe|Chicco|Colgate|Corsair|Cosori|Crucial|De'Longhi|Dodot|Dove|Duracell|Durex|Dyson|Ecovacs|Energizer|EPSON|Eucerin|Eufy|Fairy|Garmin|Garnier|Gillette|Google|Hasbro|HP|Huawei|Hisense|iRobot|JBL|Kingston|Krups|L'Oréal|Lacoste|La Roche-Posay|Le Creuset|LEGO|Lenovo|LG|Lodge|Logitech|Makita|Mattel|Maybelline|Meta Quest|Microsoft|Moulinex|MSI|Neutrogena|Nespresso|Nike|Ninja|Nintendo|Nivea|Oral-B|Panasonic|Philips|Philips Hue|Play-Doh|Playmobil|PlayStation|Puma|Pyrex|Ravensburger|Razer|Remington|Ring|Roborock|Roidmi|Rowenta|Russell Hobbs|Samsung|SanDisk|Scottex|Seagate|Sennheiser|Sony|Soundcore|Stanley|Tapo|TCL|Tefal|Tommee Tippee|TP-Link|Tupperware|Ugreen|Vileda|WMF|Xiaomi|Zyliss|Alhambra|Almirón|Arencia|Bellissima Imetec|Easyworkz|El Águila|Estrella Galicia|G7|ghd|LactoJoy|Lee|Levi's|Mahou|Maurten|Moroccanoil|NYX Professional Makeup|RAXCO|Regenail|San Miguel|Tru Niagen|Vasco|Venen Engel|Amstel|Arkopharma|Boiron|Heineken|Hyperice|Mádara|Omegor|Patagonia|Paulaner|Steelcase|Yum Asia`.split("|");
/** Marcas que también son palabras corrientes: solo cuentan si el nombre empieza por ellas. */
const AMBIGUOUS = new Set(["pronto", "colon", "finish", "amazon", "ring", "stanley", "alhambra", "lee", "vasco", "g7", "san miguel", "patagonia"]);

const plain = (text: string) => normalize(text).replace(/['’´`]/g, "").replace(/[^a-z0-9+]+/g, " ").trim();

/** Prepara el reconocimiento con las marcas que ya hay en el catálogo, escritas como allí. */
export function brandFinder(catalogBrands: (string | null)[]): (name: string) => string | null {
  const brands = new Map<string, string>();
  for (const brand of [...COMMON_BRANDS, ...catalogBrands]) if (brand && plain(brand).length > 1) brands.set(plain(brand), brand);
  // La más larga primero: «Philips Hue» antes que «Philips».
  const list = [...brands].sort((a, b) => b[0].length - a[0].length);
  return (name) => {
    const text = ` ${plain(name)} `;
    let best: { at: number; brand: string } | null = null;
    for (const [key, brand] of list) {
      const at = text.indexOf(` ${key} `);
      // «Cargador para iPhone compatible con Apple» no es de Apple.
      if (at < 0 || /(?: para| con| compatible| de tipo| estilo| tipo)$/.test(text.slice(0, at))) continue;
      if (AMBIGUOUS.has(key) && at > 0) continue; // solo si abre el nombre
      if (!best || at < best.at) best = { at, brand };
    }
    return best?.brand ?? null;
  };
}

const known = brandFinder([]);
/** Detrás de estas palabras puede venir la marca de otro producto: «Funda de silicona para iPhone, Samsung y Xiaomi». */
const ABOUT_ANOTHER = /\b(?:para|compatible|tipo|estilo|imitacion|sustituye|repuestos?|recambios?)\b/;

/** Marca para enseñar sin que la revise nadie: ante la duda, null. */
export function brandInName(name: string): string | null {
  const brand = known(name);
  if (!brand) return null;
  const text = ` ${plain(name)} `;
  return ABOUT_ANOTHER.test(text.slice(0, text.indexOf(` ${plain(brand)} `))) ? null : brand;
}

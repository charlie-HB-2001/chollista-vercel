import type { Product } from "@/lib/types";

/**
 * Catálogo canónico de productos.
 *
 * Un producto aparece una sola vez aunque se publique en Favoritos y en Chollos.
 * Los ASIN «resolved» se obtuvieron resolviendo el enlace original de la fuente
 * hasta su ficha de amazon.es (diciembre de 2026). Se guarda solo el ASIN:
 * los enlaces de afiliado de terceros se descartan.
 */
type P = Omit<Product, "status" | "image" | "linkStatus"> &
  Partial<Pick<Product, "status" | "image" | "linkStatus">>;

const raw: P[] = [
  // ——— Tecnología ———
  { id: "p-fire-tv-stick-hd", slug: "amazon-fire-tv-stick-hd", name: "Fire TV Stick HD", brand: "Amazon", categoryId: "tecnologia", asin: "B0DJGCX6Q2",
    description: "Convierte cualquier televisor con HDMI en una tele inteligente. Mando por voz con Alexa y acceso a las principales plataformas de streaming.",
    keywords: ["streaming", "televisión", "alexa", "hdmi"] },
  { id: "p-soundcore-p31i", slug: "soundcore-p31i-anker", name: "Auriculares Soundcore P31i", brand: "Anker", categoryId: "tecnologia", asin: "B0FNWCYLZN",
    description: "Auriculares inalámbricos con cancelación de ruido y estuche compacto. Una opción equilibrada para el día a día sin gastar de más.",
    keywords: ["auriculares", "bluetooth", "inalámbricos", "cancelación de ruido"] },
  { id: "p-tapo-c200", slug: "tapo-c200", name: "Cámara de vigilancia Tapo C200", brand: "TP-Link Tapo", categoryId: "tecnologia", asin: "B07XLML2YS",
    description: "Cámara wifi de interior con giro motorizado, visión nocturna y avisos en el móvil. Sencilla de instalar y de manejar desde la app.",
    keywords: ["cámara", "vigilancia", "seguridad", "wifi", "mascotas", "bebé"] },
  { id: "p-anker-nano-ii-65w", slug: "anker-nano-ii-65w", name: "Cargador Anker Nano II 65 W", brand: "Anker", categoryId: "tecnologia", asin: "B09LLRNGSD",
    description: "Cargador USB-C compacto con potencia suficiente para portátil, tablet y móvil. Ideal para viajar con un solo enchufe.",
    keywords: ["cargador", "usb-c", "portátil", "gan"] },
  { id: "p-anker-zolo-20000", slug: "anker-zolo-20000", name: "Batería externa Anker Zolo 20.000 mAh", brand: "Anker", categoryId: "tecnologia", asin: "B0DSZKKJTK",
    description: "Batería externa de gran capacidad para varias cargas completas del móvil. Práctica para viajes y días largos fuera de casa.",
    keywords: ["powerbank", "batería", "carga", "viaje"] },
  { id: "p-cellularline-soporte-coche", slug: "cellularline-soporte-movil-coche", name: "Soporte de móvil para el coche", brand: "Cellularline", categoryId: "tecnologia", asin: "B01IQODSRS",
    description: "Soporte discreto que mantiene el móvil firme a la vista mientras conduces. Montaje sencillo y sin complicaciones.",
    keywords: ["soporte", "coche", "móvil", "gps"] },
  { id: "p-arrancador-baterias", slug: "arrancador-baterias-coche", name: "Arrancador de baterías de coche", brand: null, categoryId: "tecnologia", asin: "B0H83KYMTF",
    description: "Arrancador portátil para sacarte de un apuro cuando la batería del coche se queda sin carga. Conviene llevarlo siempre en el maletero.",
    keywords: ["arrancador", "batería", "coche", "emergencia"] },
  { id: "p-rekion-proyector", slug: "rekion-proyector-portatil", name: "Proyector portátil con pantalla de 60\"", brand: "REKION", categoryId: "tecnologia", asin: "B0HJRF547K",
    description: "Proyector compacto que se acompaña de una pantalla de 60 pulgadas. Pensado para noches de cine en casa o al aire libre.",
    keywords: ["proyector", "cine", "pantalla"] },

  // ——— Limpieza y hogar ———
  { id: "p-syntecno-aspiradora", slug: "syntecno-aspiradora-sin-cable", name: "Aspiradora sin cable", brand: "Syntecno", categoryId: "limpieza-hogar", asin: "B0H2Q6G2MK",
    description: "Aspiradora escoba ligera y sin cable para pasadas rápidas por toda la casa, sin depender del enchufe.",
    keywords: ["aspiradora", "escoba", "sin cable"] },
  { id: "p-piarhlie-aspiradora-mano", slug: "piarhlie-aspiradora-de-mano", name: "Aspiradora de mano 30 kPa", brand: "Piarhlie", categoryId: "limpieza-hogar", asin: "B0HPLCQZSW",
    description: "Aspiradora de mano potente y manejable para el coche, el sofá o las migas de la mesa.",
    keywords: ["aspiradora", "mano", "coche"] },
  { id: "p-lefant-m1", slug: "lefant-m1", name: "Robot aspirador y friegasuelos M1", brand: "Lefant", categoryId: "limpieza-hogar", asin: "B0FQPD78WL",
    description: "Robot que aspira y friega de forma programada. Una ayuda constante para mantener los suelos limpios sin pensar en ello.",
    keywords: ["robot", "aspirador", "friegasuelos", "fregona"] },
  { id: "p-calefactor-ceramico", slug: "calefactor-ceramico-bajo-consumo", name: "Calefactor cerámico de bajo consumo", brand: null, categoryId: "limpieza-hogar", asin: "B0HDXVJTQ9",
    description: "Calefactor compacto que calienta una estancia en poco tiempo. Útil para baños, despachos o habitaciones pequeñas.",
    keywords: ["calefactor", "calefacción", "invierno", "cerámico"] },
  { id: "p-cecotec-readywarm-1500", slug: "cecotec-readywarm-1500", name: "Calefactor ReadyWarm 1500", brand: "Cecotec", categoryId: "limpieza-hogar", asin: "B0BPYVWS6Y",
    description: "Calefactor de sobremesa sencillo y fácil de mover de una habitación a otra. Un apoyo práctico en los días más fríos.",
    keywords: ["calefactor", "calefacción", "invierno"] },
  { id: "p-aidea-microfibra", slug: "aidea-panos-microfibra-12", name: "Paños de microfibra (12 unidades)", brand: "AIDEA", categoryId: "limpieza-hogar", asin: "B07ZDRVRPP",
    description: "Paños absorbentes que no dejan pelusa. Sirven para cristales, cocina, coche y polvo, y aguantan muchos lavados.",
    keywords: ["microfibra", "paños", "limpieza", "bayetas"] },
  { id: "p-pronto-plumero", slug: "pronto-plumero-recambios", name: "Plumero con recambios", brand: "Pronto", categoryId: "limpieza-hogar", asin: "B001BRTLFQ",
    description: "Plumero que atrapa el polvo en lugar de moverlo de sitio. Los recambios permiten usarlo durante meses.",
    keywords: ["plumero", "polvo", "recambios"] },
  { id: "p-cepillos-juntas", slug: "cepillos-juntas-rincones", name: "Cepillos para juntas y rincones", brand: null, categoryId: "limpieza-hogar", asin: "B0FWZHHJHY",
    description: "Cepillos estrechos para llegar a juntas de azulejos, raíles de ventanas y rincones donde no entra una bayeta.",
    keywords: ["cepillo", "juntas", "rincones", "limpieza"] },

  // ——— Cocina ———
  { id: "p-arcos-mondadores", slug: "arcos-cuchillos-mondadores-6", name: "Cuchillos mondadores (6 unidades)", brand: "Arcos", categoryId: "cocina", asin: "B072FGV2YH",
    description: "Cuchillos pequeños de uso diario para pelar y cortar fruta y verdura. Un básico de cualquier cajón de cocina.",
    keywords: ["cuchillos", "mondador", "pelar"] },
  { id: "p-arcos-chuleteros", slug: "arcos-cuchillos-chuleteros", name: "Cuchillos chuleteros", brand: "Arcos", categoryId: "cocina", asin: "B005LR73R0",
    description: "Cuchillos de mesa para carne, con buen filo y un mango cómodo. De fabricación española.",
    keywords: ["cuchillos", "chuletero", "carne", "mesa"] },
  { id: "p-innovagoods-descongelacion", slug: "innovagoods-tabla-descongelacion", name: "Tabla de descongelación rápida", brand: "InnovaGoods", categoryId: "cocina", asin: "B07BXTS27X",
    description: "Bandeja que acelera la descongelación de alimentos sin electricidad ni microondas.",
    keywords: ["descongelar", "tabla", "bandeja"] },
  { id: "p-tatay-porta-embutidos", slug: "tatay-porta-embutidos-4", name: "Porta embutidos (set de 4)", brand: "TATAY", categoryId: "cocina", asin: "B09HV438VV",
    description: "Recipientes herméticos para guardar embutido y queso ordenados en la nevera y conservarlos mejor.",
    keywords: ["fiambrera", "embutido", "nevera", "táper"] },
  { id: "p-joseph-joseph-mandolina", slug: "joseph-joseph-mandolina-multi-grip", name: "Mandolina Multi-Grip", brand: "Joseph Joseph", categoryId: "cocina", asin: "B07YGZYLG8",
    description: "Mandolina compacta para cortar en láminas finas y uniformes con un agarre seguro.",
    keywords: ["mandolina", "cortar", "verduras"] },
  { id: "p-chillys-switch", slug: "chillys-switch", name: "Vaso Switch", brand: "Chilly's", categoryId: "cocina", asin: "B0D1ZS6SLJ",
    description: "Vaso térmico reutilizable para llevar café o bebidas frías. Diseño cuidado y tapa práctica.",
    keywords: ["vaso", "térmico", "café", "reutilizable"] },
  { id: "p-ninja-luxe-pro", slug: "ninja-luxe-pro-3-en-1", name: "Cafetera Luxe Pro 3 en 1", brand: "Ninja", categoryId: "cocina", asin: "B0DFCSJF35",
    description: "Cafetera que combina espresso, café de filtro y café frío en un solo aparato, con molinillo integrado.",
    keywords: ["cafetera", "espresso", "café", "molinillo"] },

  // ——— Belleza ———
  { id: "p-medicube-jelly-cream", slug: "medicube-jelly-cream-colageno", name: "Jelly Cream con colágeno", brand: "medicube", categoryId: "belleza", asin: "B0CM2PPNMW",
    description: "Crema de textura gel con colágeno, ligera y fácil de absorber. Cosmética coreana para la rutina diaria.",
    keywords: ["crema", "colágeno", "coreana", "hidratante"] },
  { id: "p-medicube-capsule-cream", slug: "medicube-capsule-cream-vitamina-c", name: "Capsule Cream con vitamina C", brand: "medicube", categoryId: "belleza", asin: "B0D2Z3GGCY",
    description: "Crema facial con vitamina C pensada para aportar luminosidad. Cosmética coreana.",
    keywords: ["crema", "vitamina c", "coreana", "luminosidad"] },
  { id: "p-loreal-revitalift-filler", slug: "loreal-revitalift-filler-serum", name: "Revitalift Filler sérum", brand: "L'Oréal Paris", categoryId: "belleza", asin: "B08B21PRLM",
    description: "Sérum con ácido hialurónico para la rutina antiedad. Un clásico de farmacia y supermercado.",
    keywords: ["sérum", "hialurónico", "antiedad"] },
  { id: "p-biodance-vita-c", slug: "biodance-radiant-vita-c-mascarilla", name: "Mascarilla Radiant Vita C", brand: "BIODANCE", categoryId: "belleza", asin: "B0DPM1D9N2",
    description: "Mascarilla facial de cosmética coreana con vitamina C para un extra de luminosidad.",
    keywords: ["mascarilla", "vitamina c", "coreana"] },
  { id: "p-neutrogena-hydro-boost", slug: "neutrogena-hydro-boost-gel", name: "Hydro Boost gel de agua", brand: "Neutrogena", categoryId: "belleza", asin: "B01MF9YDQN",
    description: "Hidratante en gel de textura fresca que deja la piel cómoda sin sensación grasa.",
    keywords: ["hidratante", "gel", "crema"] },
  { id: "p-maybelline-vinyl-ink", slug: "maybelline-superstay-vinyl-ink", name: "SuperStay Vinyl Ink", brand: "Maybelline", categoryId: "belleza", asin: "B09NQG78ND",
    description: "Labial líquido de larga duración con acabado brillante.",
    keywords: ["labial", "pintalabios", "maquillaje"] },

  // ——— Cuidado personal ———
  { id: "p-philips-oneblade-360", slug: "philips-oneblade-360", name: "OneBlade 360", brand: "Philips", categoryId: "cuidado-personal", asin: "B0DXLBZF4Q",
    description: "Recortadora y afeitadora híbrida que se adapta al contorno de la cara. Sirve para recortar, perfilar y afeitar.",
    keywords: ["afeitadora", "barba", "recortadora"] },
  { id: "p-braun-series-5-recortadora", slug: "braun-recortadora-todo-en-uno-series-5", name: "Recortadora todo en uno Series 5", brand: "Braun", categoryId: "cuidado-personal", asin: "B0DQWQJ1MY",
    description: "Kit multiusos con varios cabezales para barba, cabello y cuerpo.",
    keywords: ["recortadora", "barba", "cortapelos"] },
  { id: "p-braun-mini-depiladora", slug: "braun-mini-depiladora-facial", name: "Mini depiladora facial", brand: "Braun", categoryId: "cuidado-personal", asin: "B0H1CWKZ8J",
    description: "Depiladora facial pequeña y discreta para retoques rápidos. Cabe en cualquier neceser.",
    keywords: ["depiladora", "facial", "vello"] },
  { id: "p-oralb-io9", slug: "oral-b-io-9", name: "Cepillo eléctrico iO 9", brand: "Oral-B", categoryId: "cuidado-personal", asin: "B0B5FFT1BQ",
    description: "Cepillo de dientes eléctrico de gama alta con varios modos de limpieza y seguimiento desde la app.",
    keywords: ["cepillo", "dientes", "eléctrico"] },
  { id: "p-zealza-irrigador", slug: "zealza-irrigador-dental-portatil", name: "Irrigador dental portátil", brand: "Zealza", categoryId: "cuidado-personal", asin: "B0H28J8BYM",
    description: "Irrigador recargable y compacto para completar la limpieza entre dientes, también de viaje.",
    keywords: ["irrigador", "dental", "dientes"] },

  // ——— Básicos de casa ———
  { id: "p-colon-gel-134", slug: "colon-detergente-gel-134-dosis", name: "Detergente Colon gel (134 dosis)", brand: "Colon", categoryId: "basicos-casa", asin: "B01BMCT1ZY",
    description: "Detergente líquido en formato grande para muchas lavadoras sin tener que reponer.",
    keywords: ["detergente", "lavadora", "ropa"] },
  { id: "p-ariel-pods-4", slug: "ariel-pods-todo-en-1-pack-4", name: "Ariel PODS Todo en 1 (pack de 4)", brand: "Ariel", categoryId: "basicos-casa", asin: "B0H1QGSTRV",
    description: "Cápsulas de detergente listas para usar. El pack de cuatro cubre muchas semanas de colada.",
    keywords: ["detergente", "cápsulas", "lavadora"] },
  { id: "p-finish-infinity-shine-100", slug: "finish-ultimate-infinity-shine-100", name: "Finish Ultimate Infinity Shine (100)", brand: "Finish", categoryId: "basicos-casa", asin: "B09QXMZHV8",
    description: "Pastillas para lavavajillas de gama alta en formato de 100 unidades.",
    keywords: ["lavavajillas", "pastillas"] },
  { id: "p-nicky-ultrasoft", slug: "nicky-ultrasoft-papel-higienico", name: "Papel higiénico Nicky Ultrasoft", brand: "Nicky", categoryId: "basicos-casa", asin: "B00XA18ANA",
    description: "Papel higiénico suave en formato ahorro.",
    keywords: ["papel higiénico", "baño"] },
  { id: "p-foxy-seda-30", slug: "foxy-seda-papel-higienico-30", name: "Papel higiénico Foxy Seda (30 rollos)", brand: "Foxy", categoryId: "basicos-casa", asin: "B07CC6SWQM",
    description: "Papel higiénico de tacto suave en un formato de 30 rollos que dura semanas.",
    keywords: ["papel higiénico", "baño"] },
  { id: "p-dodot-pure-aqua-1152", slug: "dodot-pure-aqua-toallitas-1152", name: "Toallitas Dodot Pure Aqua (1.152 unidades)", brand: "Dodot", categoryId: "basicos-casa", asin: "B0DP7K72L5",
    description: "Toallitas para bebé con alto contenido en agua, en un formato grande para no quedarse sin ellas.",
    keywords: ["toallitas", "bebé", "pañal"] },

  // ——— Niños y familia ———
  { id: "p-playdoh-24", slug: "play-doh-pack-24-botes", name: "Play-Doh pack de 24 botes", brand: "Play-Doh", categoryId: "ninos-familia", asin: "B0797GCR6W",
    description: "Surtido de 24 botes de plastilina de colores para tardes de manualidades.",
    keywords: ["plastilina", "juguete", "manualidades"] },
  { id: "p-cookeez-pancake", slug: "cookeez-makery-pancake-treatz", name: "Cookeez Makery Pancake Treatz", brand: "Cookeez Makery", categoryId: "ninos-familia", asin: "B0CPMDPPTT",
    description: "Juguete de cocina con sorpresa: se «cocinan» tortitas y aparece un peluche.",
    keywords: ["juguete", "cocina", "peluche", "sorpresa"] },
  { id: "p-quickstop-family", slug: "quickstop-family", name: "Quickstop Family", brand: null, categoryId: "ninos-familia", asin: "B0F33P8VJ6",
    description: "Juego de mesa rápido para jugar en familia y con amigos.",
    keywords: ["juego de mesa", "familia", "cartas"] },

  // ——— Solo en Chollos ———
  { id: "p-little-live-pets-mango", slug: "little-live-pets-monito-mango", name: "Monito interactivo Mango", brand: "Little Live Pets", categoryId: "ninos-familia", asin: "B0CPMDY8GL",
    description: "Mono de peluche interactivo con sonidos y gestos: mueve la boca, se chupa el dedo y se cuelga de manos y pies.",
    keywords: ["mono", "peluche", "interactivo", "juguete", "navidad", "regalo"] },
  { id: "p-mizon-crema-colageno", slug: "mizon-crema-facial-colageno", name: "Crema facial con colágeno", brand: "MIZON", categoryId: "belleza", asin: "B07TXV26WD",
    description: "Crema hidratante de cosmética coreana con extracto de colágeno marino, en formato de 75 ml.",
    keywords: ["crema", "colágeno", "coreana", "hidratante", "facial"] },
];

export const products: Product[] = raw.map((p) => ({
  status: "active",
  image: null,
  linkStatus: p.asin ? "resolved" : "pending_review",
  ...p,
}));

export const productById: Record<string, Product> = Object.fromEntries(
  products.map((p) => [p.id, p]),
);

import type { GuideSource } from "./guides";

/**
 * Lo que añadimos a la ficha de un producto: datos publicados por su fabricante y nuestra
 * lectura de ellos. Reglas en docs/GUIAS.md: sin precios, valoraciones ni datos de Amazon.
 *
 * Solo las fichas que tienen uno se ofrecen a Google; las demás son demasiado breves.
 */
export interface ProductProfile {
  /** Modelo exacto del que son los datos. */
  model: string;
  /** Título y resumen para buscadores. */
  metaTitle: string;
  metaDescription: string;
  facts: { label: string; value: string }[];
  /** Para quién encaja, a la vista de esos datos. */
  fits: string;
  /** Límites y dudas que conviene conocer antes de comprar. */
  mind: string[];
  sources: GuideSource[];
  reviewedAt: string;
}

/**
 * Por ASIN y no por dirección: si una ficha pasa a apuntar a otro modelo, estos datos dejan
 * de salir en ella en lugar de quedarse equivocados.
 */
const profiles: Record<string, ProductProfile> = {
  B07XLML2YS: {
    model: "TP-Link Tapo C200 (versión 5)",
    metaTitle: "Tapo C200: características y qué mirar antes",
    metaDescription: "Datos de TP-Link sobre la cámara Tapo C200: resolución, giro, visión nocturna, tarjeta y wifi. Y lo que no hace, para decidir si te vale.",
    facts: [
      { label: "Imagen", value: "1080p a 30 imágenes por segundo" },
      { label: "Giro", value: "360° en horizontal, desde el móvil" },
      { label: "Visión nocturna", value: "Hasta 12 m" },
      { label: "Avisos", value: "Movimiento, personas y llanto de bebé" },
      { label: "Sonido", value: "En los dos sentidos: se oye y se puede hablar" },
      { label: "Grabación", value: "Tarjeta microSD de hasta 512 GB, que no viene incluida, o nube de pago" },
      { label: "Wifi", value: "Solo 2,4 GHz" },
      { label: "Tamaño y peso", value: "85,4 × 86,8 × 117,7 mm y 190 g" },
    ],
    fits: "Para vigilar una habitación desde el móvil y poder mirar a los lados sin mover la cámara. Con una tarjeta microSD graba sin pagar una suscripción.",
    mind: [
      "Compra la tarjeta aparte si quieres guardar vídeos: sin ella ni la nube, solo verás la imagen en directo.",
      "Si tu router junta las redes de 2,4 y 5 GHz, la cámara usará la de 2,4. Comprueba que está activada.",
      "Hay varias versiones con el mismo nombre. Estos datos son de la 5.",
    ],
    sources: [{ publisher: "TP-Link", title: "Ficha técnica de la Tapo C200", url: "https://static.tp-link.com/upload/product-overview/2026/202608/20260817/Tapo_C200_5.0_Datasheet_ES.pdf" }],
    reviewedAt: "2026-12-25",
  },
  B0FNWCYLZN: {
    model: "Soundcore P31i",
    metaTitle: "Soundcore P31i: autonomía, cancelación y resistencia",
    metaDescription: "Qué dice Anker de los auriculares Soundcore P31i: cancelación de ruido, horas de batería con y sin estuche, LDAC y resistencia al agua.",
    facts: [
      { label: "Cancelación de ruido", value: "Adaptativa, de hasta 52 dB" },
      { label: "Autonomía con cancelación", value: "8 horas, y 40 con las cargas del estuche" },
      { label: "Autonomía total sin cancelación", value: "50 horas con el estuche" },
      { label: "Sonido", value: "Admite LDAC" },
      { label: "Llamadas", value: "6 micrófonos" },
      { label: "Resistencia", value: "IP55: polvo y chorros de agua" },
    ],
    fits: "Para quien quiere aislarse del ruido en el transporte o al trabajar y no cargar el estuche a diario. La protección IP55 aguanta sudor y lluvia, pero no meterlos en el agua.",
    mind: [
      "LDAC solo funciona si tu móvil también lo admite. Los iPhone no lo hacen.",
      "Las horas de batería son las que mide el fabricante. Con el volumen alto duran menos.",
      "Los 52 dB son el máximo anunciado, no lo que se reduce cualquier ruido: las voces se atenúan menos que un motor.",
    ],
    sources: [{ publisher: "Anker", title: "Soundcore P31i", url: "https://www.anker.com/es/products/d1202-p31i-wirless-earbuds-with-anc" }],
    reviewedAt: "2026-12-25",
  },
  B09LLRNGSD: {
    model: "Anker 735 (Nano II 65W), A2667",
    metaTitle: "Anker Nano II 65 W: puertos y reparto de potencia",
    metaDescription: "Cuánta potencia da cada puerto del cargador Anker Nano II 65 W cuando conectas uno, dos o tres aparatos, según Anker, y para quién encaja.",
    facts: [
      { label: "Puertos", value: "Dos USB-C y un USB-A" },
      { label: "Un aparato por USB-C", value: "65 W" },
      { label: "Dos aparatos por USB-C", value: "45 W y 20 W" },
      { label: "Los tres puertos", value: "40 W, 12 W y 12 W" },
      { label: "Tamaño", value: "38,3 × 29,1 × 66,1 mm" },
    ],
    fits: "Para sustituir varios cargadores por uno en un viaje: un portátil que pida hasta 65 W, o un portátil ligero y un móvil a la vez.",
    mind: [
      "Con dos aparatos, el portátil recibe 45 W como mucho. Si el tuyo pide 65 W, cargará más despacio.",
      "Usa el puerto marcado como USB-C 1 para lo que más potencia pida: es el que más recibe cuando se reparten.",
    ],
    sources: [{ publisher: "Anker", title: "Anker 735 Charger (Nano II 65W)", url: "https://anker.com/eu-en/products/a2667" }],
    reviewedAt: "2026-12-25",
  },
  B0DSZKKJTK: {
    model: "Anker Zolo 20.000 mAh, 45 W, con dos cables (A1689)",
    metaTitle: "Anker Zolo 20.000 mAh: potencia, puertos y cables",
    metaDescription: "Batería externa Anker Zolo de 20.000 mAh según su fabricante: 45 W, dos cables USB-C integrados y cuatro salidas. Y qué comprobar para volar.",
    facts: [
      { label: "Capacidad", value: "20.000 mAh" },
      { label: "Potencia máxima", value: "45 W" },
      { label: "Cables", value: "Dos USB-C integrados" },
      { label: "Otros puertos", value: "Un USB-C y un USB-A" },
      { label: "Cargas", value: "Unas 4 completas de un iPhone 16, según Anker" },
    ],
    fits: "Para viajes y días largos sin enchufe, sobre todo si sueles olvidar el cable. Los 45 W cargan rápido un móvil y ayudan a un portátil ligero.",
    mind: [
      "Para volar cuentan los vatios hora, que Anker no indica en su web: míralos en la propia batería. Hasta 100 Wh puede ir en cabina.",
      "Los cables integrados son USB-C. Un iPhone anterior al 15 necesita el suyo.",
    ],
    sources: [{ publisher: "Anker", title: "Anker Zolo Power Bank 20.000 mAh, 45 W", url: "https://www.anker.com/es/products/a1689051" }],
    reviewedAt: "2026-12-25",
  },
  B0BPYVWS6Y: {
    model: "Cecotec ReadyWarm 1500 Max Ceramic",
    metaTitle: "Cecotec ReadyWarm 1500 Max: datos y consumo",
    metaDescription: "Potencia, modos y protecciones del calefactor Cecotec ReadyWarm 1500 Max Ceramic según su manual, y cuánta electricidad gasta por hora.",
    facts: [
      { label: "Potencia", value: "1.500 W" },
      { label: "Tipo", value: "Cerámico con ventilador, de sobremesa" },
      { label: "Modos", value: "Ventilador, calor medio y calor máximo" },
      { label: "Temperatura", value: "Termostato regulable" },
      { label: "Protecciones", value: "Se apaga si vuelca y si se calienta de más" },
    ],
    fits: "Para calentar un rato el sitio en el que estás, como un escritorio o un baño antes de la ducha, no para mantener caliente una casa.",
    mind: [
      "A plena potencia gasta 1,5 kWh por cada hora encendido. Multiplícalo por lo que pagas por kWh y tendrás el coste.",
      "Déjalo a la vista, al menos a un metro de cortinas y ropa, y no lo tapes.",
      "En el baño, a un metro como mínimo de la ducha o la bañera, y nunca con las manos mojadas.",
    ],
    sources: [{ publisher: "Cecotec", title: "Manual del ReadyWarm 1500 Max Ceramic", url: "https://manualslib.mx/manual/895409/Cecotec-Readywarm-1500-Max-Ceramic-White.html?page=32" }],
    reviewedAt: "2026-12-25",
  },
  B07YGZYLG8: {
    model: "Joseph Joseph Multi-Grip",
    metaTitle: "Mandolina Joseph Joseph Multi-Grip: datos y uso",
    metaDescription: "Grosores, medidas, protector y limpieza de la mandolina Multi-Grip según Joseph Joseph, y qué comprobar si buscas cortar en juliana.",
    facts: [
      { label: "Grosores", value: "Tres" },
      { label: "Cuchilla", value: "Acero inoxidable" },
      { label: "Protector", value: "Para sujetar el alimento con los dedos lejos de la cuchilla" },
      { label: "Apoyo", value: "Punta antideslizante y mango" },
      { label: "Lavavajillas", value: "Sí" },
      { label: "Medidas", value: "30 × 10 × 5,8 cm" },
    ],
    fits: "Para cortar láminas iguales de patata, calabacín o pepino sin sacar un robot de cocina. Con menos de 6 cm de grueso, ocupa poco.",
    mind: [
      "El fabricante solo habla de láminas. Si quieres juliana o rejilla, busca otro modelo.",
      "Usa siempre el protector, también con el último trozo, que es cuando más fácil es cortarse. Ten el mismo cuidado al lavarla.",
    ],
    sources: [{ publisher: "Joseph Joseph", title: "Multi-Grip Mandoline", url: "https://josephjoseph.com/products/multi-grip-mandoline" }],
    reviewedAt: "2026-12-25",
  },
  B0D1ZS6SLJ: {
    model: "Chilly's Switch",
    metaTitle: "Vaso Chilly's Switch: medidas, tapa y limpieza",
    metaDescription: "Cómo es el vaso térmico Chilly's Switch según la marca: dos formas de beber, pajita ancha de acero, medidas, peso y por qué no va al lavavajillas.",
    facts: [
      { label: "Formas de beber", value: "Como un vaso o con pajita" },
      { label: "Pajita", value: "De acero, de 12 mm de ancho, con cepillo para limpiarla" },
      { label: "Aislamiento", value: "Doble pared" },
      { label: "Medidas", value: "18,9 cm de alto como vaso y 23,9 cm con la pajita. 7,75 cm de ancho" },
      { label: "Peso", value: "357 g" },
      { label: "Lavavajillas y microondas", value: "No" },
    ],
    fits: "Para bebidas frías o espesas, como batidos y té de burbujas: la pajita ancha está pensada para eso. También sirve como vaso normal.",
    mind: [
      "Se lava a mano. Si buscas algo para meter en el lavavajillas, no es este.",
      "La tapa reduce los derrames, pero la marca no dice que sea hermética. Mejor de pie que suelto en la mochila.",
      "Con pajita mide casi 24 cm. Comprueba que cabe en el portavasos o en el hueco donde lo quieras llevar.",
    ],
    sources: [{ publisher: "Chilly's", title: "Switch", url: "https://chillys.com/es/products/switch-cup-abyss" }],
    reviewedAt: "2026-12-25",
  },
  B0DFCSJF35: {
    model: "Ninja Luxe Café Pro ES701",
    metaTitle: "Ninja Luxe Café Pro ES701: medidas y funciones",
    metaDescription: "Qué prepara la cafetera Ninja Luxe Café Pro ES701, cuánto ocupa y qué trae en la caja, con los datos del fabricante y lo que conviene medir.",
    facts: [
      { label: "Cafés", value: "Espresso, café de filtro y café frío" },
      { label: "Molinillo", value: "Integrado, con 25 ajustes. La máquina recomienda uno" },
      { label: "Prensado", value: "Integrado, con palanca" },
      { label: "Leche", value: "Calienta y espuma sola, con 5 programas, incluida espuma fría" },
      { label: "Potencia", value: "1.650 W" },
      { label: "Medidas y peso", value: "33,3 × 35,1 × 37,1 cm y 11,6 kg" },
    ],
    fits: "Para quien bebe distintos tipos de café y quiere empezar con el espresso en grano sin aprender a moler y prensar por separado.",
    mind: [
      "Mide la encimera y el hueco bajo los muebles: pesa más de 11 kg y no es para guardarla después de cada uso.",
      "Los datos son de la versión británica, ES701UK. La europea es la ES701EU: confirma el enchufe y el contenido de la caja.",
      "Sigue siendo una cafetera de brazo: hay que vaciar el filtro, limpiar la jarra y descalcificarla.",
    ],
    sources: [{ publisher: "Ninja", title: "Ninja Luxe Café Pro Series ES701UK", url: "https://sharkninja.co.uk/ninja-luxe-cafe-pro-series-es701uk/ES701UK.html" }],
    reviewedAt: "2026-12-25",
  },
  B0DXLBZF4Q: {
    model: "Philips OneBlade 360 cara y cuerpo, QP2824/31",
    metaTitle: "Philips OneBlade 360 QP2824: datos y recambios",
    metaDescription: "Autonomía, tiempo de carga, peines y duración de la cuchilla de la Philips OneBlade 360 QP2824/31, y para qué tipo de barba se queda corta.",
    facts: [
      { label: "Autonomía", value: "45 minutos" },
      { label: "Tiempo de carga", value: "Unas 8 horas" },
      { label: "Peines", value: "1, 3 y 5 mm, y uno para el cuerpo" },
      { label: "Cuchilla", value: "Dura hasta 4 meses, según Philips" },
      { label: "Uso", value: "En seco y en mojado" },
      { label: "Carga", value: "Cable USB-A. El adaptador de enchufe no viene incluido" },
    ],
    fits: "Para barba corta, de tres días o con contornos, y para quien prefiere una sola herramienta en la ducha.",
    mind: [
      "El peine más largo es de 5 mm. Para una barba más larga hace falta otra máquina.",
      "Cuenta con el gasto de las cuchillas: a razón de una cada cuatro meses, son tres al año.",
      "Si se queda sin batería, la espera es larga: cárgala por la noche.",
    ],
    sources: [{ publisher: "Philips", title: "OneBlade 360 cara y cuerpo, QP2824/31", url: "https://www.philips.co.uk/shop/UK_Loyaltyshop/personal-care/oneblade-trim-edge-and-shave/oneblade-360-face-plus-body/p/QP2824_31" }],
    reviewedAt: "2026-12-25",
  },
  B0DQWQJ1MY: {
    model: "Braun All-in-One Series 5 AIO5565",
    metaTitle: "Braun Series 5 AIO5565: longitudes y autonomía",
    metaDescription: "Datos de Braun sobre la recortadora todo en uno AIO5565: 14 longitudes de 0,5 a 21 mm, autonomía y agua. Y cuándo compensa frente a otras.",
    facts: [
      { label: "Usos", value: "13 en 1, para barba, pelo y cuerpo" },
      { label: "Longitudes", value: "14, de 0,5 a 21 mm" },
      { label: "Autonomía", value: "Hasta 120 minutos" },
      { label: "Batería", value: "Ion de litio" },
      { label: "Agua", value: "Resistente al agua" },
    ],
    fits: "Para quien se arregla la barba y también se corta el pelo en casa: llega a 21 mm y la batería da para varias sesiones.",
    mind: [
      "Son muchas piezas. Si solo te recortas la barba, usarás dos o tres.",
      "Braun no dice en su ficha cada cuánto hay que cambiar la cuchilla ni si hay recambio. Pregúntalo antes si te importa.",
    ],
    sources: [{ publisher: "Braun", title: "Recortadora todo en uno Series 5 AIO5565", url: "https://es.braun.com/es-es/male-grooming/stylers-and-trimmers/all-in-one-trimmers/all-in-one-series-5-aio5565" }],
    reviewedAt: "2026-12-25",
  },
  B0B5FFT1BQ: {
    model: "Oral-B iO Series 9",
    metaTitle: "Oral-B iO 9: modos, sensor de presión y pantalla",
    metaDescription: "Los siete modos del cepillo Oral-B iO 9, su sensor de presión y su temporizador, según la marca. Y qué comprobar del paquete antes de comprarlo.",
    facts: [
      { label: "Modos", value: "Siete: diario, sensible, encías, intenso, blanqueante, lengua y supersensible" },
      { label: "Presión", value: "Sensor que avisa si aprietas demasiado" },
      { label: "Temporizador", value: "2 minutos, con un aviso cada 30 segundos para cambiar de zona" },
      { label: "Seguimiento", value: "Reconoce las zonas de la boca que has cepillado" },
      { label: "Pantalla", value: "En color, en el mango" },
      { label: "Cabezal", value: "Redondo, de la gama iO" },
    ],
    fits: "Para quien aprieta demasiado al cepillarse o se deja zonas, y va a hacer caso de los avisos del cepillo.",
    mind: [
      "Los recambios tienen que ser de la gama iO: los de otros cepillos Oral-B no encajan.",
      "El temporizador y el sensor de presión también están en cepillos más sencillos. Lo que añade este son la pantalla, los modos y el seguimiento.",
      "Se vende en paquetes distintos, con uno o varios cabezales y con o sin estuche que carga. Mira qué incluye el tuyo.",
    ],
    sources: [{ publisher: "Oral-B", title: "iO Series 9 Electric Toothbrush", url: "https://prod-sa.oralb.com/en/products/electric-toothbrushes/io/iO9" }],
    reviewedAt: "2026-12-25",
  },
  B0CM2PPNMW: {
    model: "medicube Collagen Jelly Cream",
    metaTitle: "medicube Collagen Jelly Cream: uso e ingredientes",
    metaDescription: "Cómo se usa la Collagen Jelly Cream de medicube por la mañana y por la noche, qué ingredientes destaca la marca y a quién puede no convenirle.",
    facts: [
      { label: "Formatos", value: "50 y 110 ml" },
      { label: "Ingredientes que destaca la marca", value: "Niacinamida, colágeno hidrolizado y soluble, adenosina y escualano" },
      { label: "Por la mañana", value: "Poca cantidad tras la limpieza, y esperar a que se absorba antes del maquillaje" },
      { label: "Por la noche", value: "Más cantidad, sin acercarse a los ojos ni a la boca" },
      { label: "Perfume", value: "Sí, figura en la lista de ingredientes" },
    ],
    fits: "Para quien prefiere una textura de gel a una crema densa y quiere un solo producto para mañana y noche.",
    mind: [
      "Lleva perfume. Si tu piel reacciona a las fragancias, pruébala antes en una zona pequeña o busca una sin perfume.",
      "La marca aconseja no combinarla con productos muy ácidos.",
      "La marca no anuncia protección solar: por la mañana hace falta otro producto para eso.",
    ],
    sources: [{ publisher: "medicube", title: "Collagen Niacinamide Jelly Cream", url: "https://medicube.us/ja/products/collagen-niacinamide-jelly-cream" }],
    reviewedAt: "2026-12-25",
  },
  B08B21PRLM: {
    model: "L'Oréal Paris Revitalift Filler, sérum con ácido hialurónico",
    metaTitle: "Sérum Revitalift Filler: cómo y cuándo aplicarlo",
    metaDescription: "En qué orden va el sérum Revitalift Filler de L'Oréal Paris, cuánta cantidad poner y qué concentración de ácido hialurónico lleva, según la marca.",
    facts: [
      { label: "Ácido hialurónico", value: "1,5 %" },
      { label: "Cuándo", value: "Mañana y noche, con la piel limpia" },
      { label: "Orden", value: "Primero el sérum, luego el contorno de ojos y al final la crema" },
      { label: "Cantidad", value: "Unas gotas en las mejillas, extendidas de dentro hacia fuera" },
      { label: "Zonas", value: "Cara, cuello y escote" },
    ],
    fits: "Para quien ya usa una crema hidratante y quiere añadir un paso antes. No la sustituye.",
    mind: [
      "Un sérum va debajo de la crema, no en su lugar.",
      "La marca no dice en su artículo para qué tipo de piel está pensado. Si la tuya es sensible, mira la lista de ingredientes del envase.",
    ],
    sources: [{ publisher: "L'Oréal Paris", title: "Sérum facial: qué es y cómo aplicarlo", url: "https://loreal-paris.es/serum-facial-que-es-como-aplicar" }],
    reviewedAt: "2026-12-25",
  },
  B09NQG78ND: {
    model: "Maybelline SuperStay Vinyl Ink",
    metaTitle: "Maybelline Vinyl Ink: cómo se aplica y se quita",
    metaDescription: "Cómo aplicar el labial SuperStay Vinyl Ink de Maybelline, cuánto tarda en secar, cuánto dura según la marca y con qué se quita sin frotar.",
    facts: [
      { label: "Antes de aplicarlo", value: "Agitar al menos 5 segundos" },
      { label: "Secado", value: "Entre 5 y 10 minutos" },
      { label: "Duración", value: "Hasta 16 horas, según la marca" },
      { label: "Acabado", value: "Brillante, efecto vinilo" },
      { label: "Cómo se quita", value: "Con agua micelar o un desmaquillante con aceite" },
      { label: "Fórmula", value: "Sin ingredientes de origen animal. Lleva perfume" },
    ],
    fits: "Para quien quiere un labial que aguante el día y con brillo, algo poco habitual en los de larga duración, que suelen ser mates.",
    mind: [
      "Si no lo dejas secar del todo antes de comer o beber, manchará.",
      "La marca avisa de que puede quedar un poco pegajoso.",
      "No sale con agua. Ten a mano un desmaquillante con aceite.",
    ],
    sources: [{ publisher: "Maybelline", title: "Super Stay Vinyl Ink", url: "https://www.maybelline.com/lip-makeup/lipstick/super-stay-vinyl-ink-longwear-liquid-lipstick?variant=Punchy" }],
    reviewedAt: "2026-12-25",
  },
  B0CPMDPPTT: {
    model: "Cookeez Makery Pancake Treatz",
    metaTitle: "Cookeez Makery Pancake Treatz: qué trae y cómo va",
    metaDescription: "Qué incluye el Cookeez Makery Pancake Treatz, cómo aparece el peluche al dar la vuelta a la tortita y qué pilas usa, según Moose Toys.",
    facts: [
      { label: "Cómo funciona", value: "Se le da la vuelta a la tortita en la sartén y aparece un peluche" },
      { label: "Se puede repetir", value: "Sí: el peluche vuelve a la sartén" },
      { label: "Incluye", value: "Sartén, espátula, masa de juguete, un peluche e instrucciones" },
      { label: "Peluches", value: "Tres distintos. Toca uno por sorpresa" },
      { label: "Pilas", value: "Tres de botón LR44, incluidas" },
    ],
    fits: "Para quien disfruta con las sorpresas y los juegos de cocinitas. La gracia está en no saber qué peluche va a salir.",
    mind: [
      "No se elige el peluche. Si compras un segundo, puede tocar repetido.",
      "Lleva pilas de botón, peligrosas si se tragan: comprueba que la tapa queda bien atornillada y guarda las gastadas fuera de su alcance.",
      "La web del fabricante no indica la edad. Mírala en la caja o en la ficha de Amazon.",
    ],
    sources: [{ publisher: "Moose Toys", title: "Cookeez Makery S2 Pancake Treatz Playset", url: "https://www.moosetoys.com/products/cookeez-makery-s2-pancake-treatz-playset" }],
    reviewedAt: "2026-12-25",
  },
  B0CPMDY8GL: {
    model: "Little Live Pets My Baby Monkey Mango",
    metaTitle: "Mono Mango de Little Live Pets: qué hace y edad",
    metaDescription: "Qué sabe hacer el mono interactivo Mango de Little Live Pets, qué trae la caja, qué pilas lleva y desde qué edad se puede regalar.",
    facts: [
      { label: "Reacciones", value: "Más de 50 sonidos y reacciones" },
      { label: "Movimiento", value: "Mueve la boca, se chupa el dedo y toma el biberón" },
      { label: "Manos y pies", value: "Se enganchan entre sí para colgarlo" },
      { label: "Incluye", value: "Mono, biberón, certificado de adopción e instrucciones. La caja sirve de trona" },
      { label: "Pilas", value: "Tres AA, incluidas" },
      { label: "Edad", value: "No apto para menores de 3 años, por las piezas pequeñas" },
      { label: "Tamaño", value: "Unos 26 cm de alto" },
    ],
    fits: "Para quien juega a cuidar muñecos: se le da el biberón, se cuelga del brazo y responde con sonidos.",
    mind: [
      "Hace ruido. No encontramos en la web del fabricante si se puede bajar el volumen.",
      "Lleva electrónica dentro y el fabricante no dice cómo lavarlo: no lo metas en la lavadora.",
      "Si hay un bebé en casa, guárdalo fuera de su alcance: tiene piezas pequeñas.",
    ],
    sources: [
      { publisher: "Moose Toys", title: "My Baby Monkey", url: "https://moosetoys.com/products/little-live-pets-my-baby-monkey-plush-single-pack" },
      { publisher: "Smyths Toys", title: "Little Live Pets My Baby Monkey Mango", url: "https://www.smythstoys.com/ie/en-ie/toys/fashion-and-dolls/little-live-pets/little-live-pets-my-baby-monkey-mango/p/235686" },
    ],
    reviewedAt: "2026-12-25",
  },
};

export const profileOf = (product: { asin: string | null }): ProductProfile | null => (product.asin && Object.hasOwn(profiles, product.asin) ? profiles[product.asin] : null);
export const allProfiles = Object.entries(profiles).map(([asin, profile]) => ({ asin, ...profile }));

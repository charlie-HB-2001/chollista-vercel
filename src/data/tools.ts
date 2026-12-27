import type { GuideBlock, GuideSource } from "./guides";

/**
 * Páginas de `/herramientas`. Mismas reglas que las guías (docs/GUIAS.md): redacción propia,
 * los datos salen de `sources`, sin precios ni valoraciones de productos. La herramienta en sí
 * está en src/components/tools y sus cuentas, en src/lib.
 */
export interface Tool {
  slug: "detector-dropshipping" | "consumo-electrico" | "potencia-por-metro-cuadrado" | "amigo-invisible" | "precio-por-unidad";
  /** Nombre corto: botón, ruta de navegación y menús. */
  name: string;
  /** Lo que resuelve, para el botón. */
  short: string;
  /** Encabezado de la página. */
  title: string;
  /** Título para buscadores. La web añade « · Chollista». */
  metaTitle: string;
  description: string;
  /** Debajo del encabezado. */
  intro: string;
  /** Tipo de aplicación, para los datos estructurados. */
  category: "UtilitiesApplication" | "LifestyleApplication" | "ShoppingApplication";
  sections: { title: string; blocks: GuideBlock[] }[];
  faqs: { question: string; answer: string }[];
  productsTitle: string;
  products: { slug: string; why: string }[];
  /** Guías y herramientas que siguen a esta. */
  guides: string[];
  sources: GuideSource[];
  /** Con qué se busca en la web. */
  keywords: string;
  reviewedAt: string;
}

export const TOOLS_PATH = "/herramientas";

const ocuCooking: GuideSource = { publisher: "OCU", title: "Freidora de aire, horno o placa: qué gasta menos", url: "https://www.ocu.org/electrodomesticos/freidoras/consejos/freidora-aire-horno-vitro" };

export const tools: Tool[] = [
  {
    slug: "detector-dropshipping",
    name: "Detector de dropshipping",
    short: "Pega un enlace de Amazon y mira si tiene señales de reventa.",
    title: "Detector de dropshipping: comprueba un producto de Amazon",
    metaTitle: "Detector de dropshipping: comprueba un enlace de Amazon",
    description: "Pega el enlace de un producto de Amazon, contesta lo que ves en su ficha y descubre cuántas señales de dropshipping tiene, de 0 a 100. Gratis y sin registro.",
    intro: "Pega el enlace, contesta unas preguntas rápidas sobre lo que ves en la ficha y te decimos cuántas señales tiene.",
    category: "ShoppingApplication",
    sections: [
      {
        title: "Qué es el dropshipping",
        blocks: [
          { p: "Es vender algo que no se tiene. La tienda cobra, pide el producto a un fabricante o a un mayorista y este te lo envía a ti. No es un timo por sí mismo, pero explica muchos problemas: esperas largas, devoluciones caras y precios varias veces más altos que en la tienda de origen." },
          { p: "La tienda responde ante ti igual que cualquier otra. La red de Centros Europeos del Consumidor recuerda que no puede mandarte a reclamar al fabricante." },
        ],
      },
      {
        title: "Cómo saber si un producto de Amazon es dropshipping",
        blocks: [
          {
            steps: [
              "Mira quién lo vende y quién lo envía. Está cerca del precio y del botón de comprar.",
              "Si lo envía el vendedor, mira la fecha de entrega. Más de 10 días suele indicar que viene de lejos.",
              "Pulsa el nombre del vendedor y busca su dirección. Tiene que identificarse.",
              "Busca el mismo producto en otras tiendas, por el nombre o por la foto. En el móvil, Google Lens busca con la imagen.",
              "Lee las opiniones. Desconfía si se juntan en unos pocos días, son vagas o no llevan la marca de compra verificada.",
            ],
          },
          {
            table: {
              caption: "Qué significa cada combinación en la ficha de Amazon",
              head: ["Vende", "Envía", "Qué quiere decir"],
              rows: [
                ["Amazon", "Amazon", "Compras a Amazon. No parece dropshipping"],
                ["Otra tienda", "Amazon", "El producto ya está en un almacén de Amazon. No parece dropshipping, aunque puede ser reventa"],
                ["Otra tienda", "Esa tienda", "Puede tenerlo o pedirlo a otro. Aquí es donde conviene mirar lo demás"],
              ],
            },
          },
        ],
      },
      {
        title: "Qué mira el detector y cuánto pesa",
        blocks: [
          { p: "Cada señal suma puntos, hasta 100. Hasta 29 hay pocas señales; de 30 a 59, algunas; desde 60, muchas. El reparto lo hemos decidido nosotros según lo que mejor distingue un caso de otro." },
          {
            table: {
              caption: "Puntos de cada señal",
              head: ["Señal", "Puntos"],
              rows: [
                ["Tarda más de 10 días", "25"],
                ["Tarda entre 5 y 10 días", "10"],
                ["No aparece la dirección del vendedor", "20"],
                ["El vendedor está fuera de la UE", "12"],
                ["Cuesta el triple o más que en otra tienda", "20"],
                ["Cuesta el doble o más", "12"],
                ["Cuesta la mitad más", "6"],
                ["Lo envía el vendedor", "15"],
                ["Sin marca o con una desconocida", "8"],
                ["Pocas opiniones o sospechosas", "5"],
                ["Nombre sin marca, larguísimo o con relleno", "4"],
                ["Menos de seis meses a la venta", "3"],
              ],
            },
          },
          { p: "Si lo vende la propia marca, el resultado no pasa de 20: puede enviar desde lejos sin que nadie lo revenda." },
          { note: "El enlace solo lleva la referencia y, a veces, el nombre. No leemos la página de Amazon, por eso te preguntamos lo que ves. Lo que no contestes no suma." },
        ],
      },
      {
        title: "Tus derechos si ya lo has comprado",
        blocks: [
          {
            list: [
              "Entrega: tiene que llegar en 30 días como máximo, salvo que acordéis otro plazo.",
              "Devolución: tienes 14 días naturales desde que lo recibes para arrepentirte, sin dar motivos. El envío de vuelta lo pagas tú, salvo que la tienda lo asuma o no te haya avisado.",
              "Vendedor de fuera de la UE: las autoridades de consumo españolas no pueden actuar contra él, y devolver un paquete puede costar más que el producto.",
            ],
          },
          { p: "Más sobre plazos y garantía en [cómo saber si un descuento es real](/guias/descuento-real)." },
        ],
      },
    ],
    faqs: [
      { question: "¿El detector puede equivocarse?", answer: "Sí. Son indicios y dependen de lo que contestes. Una tienda pequeña y honrada puede sumar puntos, y alguien que hace dropshipping con un proveedor español puede sumar muy pocos." },
      { question: "¿Amazon permite el dropshipping?", answer: "Sí, con condiciones, según la política de envío directo que da a sus vendedores. El vendedor tiene que figurar como tal en la factura y en el paquete, y encargarse de las devoluciones. No permite comprar en otra tienda para que te lo envíe a su nombre." },
      { question: "Si pone «Enviado por Amazon», ¿puede ser dropshipping?", answer: "No parece probable: el producto ya está en un almacén de Amazon cuando lo compras. Sí puede ser algo barato comprado al por mayor y revendido más caro, así que compara el precio." },
      { question: "¿Por qué hay que contestar preguntas?", answer: "Porque el enlace no dice quién vende, cuánto tarda ni cuánto cuesta, y no leemos la página de Amazon. Con la ficha delante se contestan en un minuto." },
      { question: "¿Sirve para otras tiendas?", answer: "El enlace tiene que ser de Amazon. Las señales son las mismas en cualquier web: plazo largo, vendedor sin dirección y un precio muy por encima del de otras tiendas." },
    ],
    productsTitle: "",
    products: [],
    guides: ["descuento-real", "juguetes-seguros"],
    sources: [
      { publisher: "Centro Europeo del Consumidor en España", title: "La red ECC-Net y el dropshipping", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/NI_Dropshipping_01_08_2024.pdf" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Derecho a devolver las compras realizadas a distancia", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/FOLLETO_DERECHO_DESISTIMIENTO_JULIO_2026.pdf" },
      { publisher: "Comunidad de Madrid", title: "Compras online, compras seguras", url: "https://www.comunidad.madrid/consumo/compras-online-compras-seguras" },
      { publisher: "OCU", title: "Opiniones falsas: cómo reconocerlas", url: "https://www.ocu.org/consumo-familia/compras-online/consejos/controlar-opiniones-falsas" },
      { publisher: "Xataka", title: "Cómo saber si compras a Amazon o a otra tienda", url: "https://www.xataka.com/basics/como-saber-cuando-le-estas-comprando-algo-a-amazon-directamente-marketplace" },
    ],
    keywords: "detector detectar dropshipping comprobar enlace Amazon vendedor fiable reventa AliExpress estafa timo saber si es",
    reviewedAt: "2026-12-27",
  },
  {
    slug: "consumo-electrico",
    name: "Consumo eléctrico",
    short: "Cuánto gasta cada aparato al mes, en kWh y en euros.",
    title: "Calculadora de consumo eléctrico por aparato",
    metaTitle: "Calculadora de consumo eléctrico: kWh y euros",
    description: "Elige el aparato y mira cuánta luz gasta al mes y al año, en kWh y en euros: calefactor, horno, freidora de aire, lavadora, nevera o televisor.",
    intro: "Elige un aparato y cambia los números por los tuyos. El resultado sale al momento.",
    category: "UtilitiesApplication",
    sections: [
      {
        title: "Cómo se calcula el consumo de un aparato",
        blocks: [
          { p: "Multiplica los vatios por las horas de uso y divide entre 1.000: eso son los kWh. Multiplica los kWh por el precio de tu factura y tendrás los euros." },
          {
            steps: [
              "Busca la potencia en la etiqueta del aparato o en su manual. Se mide en vatios (W).",
              "Calcula las horas de uso al día. Media hora es 0,5 y un cuarto de hora, 0,25.",
              "Copia de tu factura el precio del kWh. Si tienes tarifa por horas, usa el de la hora a la que lo enciendes.",
            ],
          },
          { note: "La cuenta supone que el aparato funciona siempre a la potencia que pones. Los que llevan termostato, como un horno, un calefactor o una freidora de aire, se paran a ratos y gastan menos." },
        ],
      },
      {
        title: "Cuánta potencia tiene cada electrodoméstico",
        blocks: [
          { p: "Son valores habituales, para hacerte una idea. El que cuenta es el de tu aparato." },
          {
            table: {
              caption: "Potencia habitual, según Endesa, Iberdrola, la OCU y Cecotec",
              head: ["Aparato", "Potencia", "1 hora"],
              rows: [
                ["Calefactor", "1.500 W", "1,5 kWh"],
                ["Aire acondicionado", "900 a 2.000 W", "0,9 a 2 kWh"],
                ["Horno", "1.200 a 3.000 W", "1,2 a 3 kWh"],
                ["Vitrocerámica", "1.500 a 2.200 W", "1,5 a 2,2 kWh"],
                ["Freidora de aire", "Hasta 1.700 W", "Hasta 1,7 kWh"],
                ["Microondas", "900 a 1.500 W", "0,9 a 1,5 kWh"],
                ["Televisor", "100 a 400 W", "0,1 a 0,4 kWh"],
              ],
            },
          },
        ],
      },
      {
        title: "Lavadora, lavavajillas y nevera: mejor con la etiqueta energética",
        blocks: [
          { p: "En estos aparatos los vatios engañan, porque cambian durante el programa o el motor se para solo. La etiqueta europea ya trae el consumo medido:" },
          { list: ["Lavadora: kWh por cada 100 ciclos.", "Lavavajillas: kWh por cada 100 ciclos, con el programa eco.", "Frigorífico y congelador: kWh al año."] },
          { p: "Al elegir lavadora o nevera, la calculadora te pide ese dato. Para un lavavajillas, usa la opción de la lavadora con los números de su etiqueta." },
        ],
      },
      {
        title: "¿Gasta menos la freidora de aire que el horno?",
        blocks: [
          { p: "En las pruebas de la OCU, sí: menos de la mitad para el mismo plato. Pero la cesta es pequeña, y si tienes que hacer varias tandas la diferencia se reduce." },
          {
            table: {
              caption: "Consumo por plato medido por la OCU",
              head: ["Plato", "Freidora de aire", "Horno"],
              rows: [
                ["Pollo asado", "0,54 kWh", "1,157 kWh"],
                ["Patatas fritas", "0,287 kWh", "0,863 kWh"],
                ["Bizcocho", "0,223 kWh", "0,71 kWh"],
              ],
            },
          },
        ],
      },
    ],
    faqs: [
      { question: "¿Cuánto gasta un calefactor de 1.500 W en una hora?", answer: "1,5 kWh si no se para en ningún momento. Cuatro horas al día durante un mes son 180 kWh." },
      { question: "¿Dónde veo el precio del kWh?", answer: "En el apartado de energía consumida de tu factura. La potencia contratada va aparte y no cambia por encender un aparato más, así que esta calculadora no la incluye." },
      { question: "¿El precio de 0,15 € por kWh es el mío?", answer: "No. Es un ejemplo redondo para que veas una cuenta hecha. Cámbialo por el de tu factura." },
      { question: "¿Qué gasta un aparato apagado?", answer: "Los que se quedan en espera siguen gastando un poco. Según Iberdrola, el modo de espera supone entre el 7 % y el 10 % del consumo de una casa." },
    ],
    productsTitle: "Calefactores de nuestro catálogo",
    products: [
      { slug: "cecotec-readywarm-1500", why: "1.500 W nominales, según su manual: 1,5 kWh por hora al máximo. Tiene termostato y se apaga si se vuelca." },
      { slug: "calefactor-ceramico-bajo-consumo", why: "Mira su potencia real en la ficha de Amazon y ponla en la calculadora." },
    ],
    guides: ["cuanto-consume-un-calefactor", "robot-aspirador-o-escoba", "pastillas-lavavajillas-o-gel"],
    sources: [
      { publisher: "Endesa", title: "Cómo calcular el consumo eléctrico de tu casa", url: "https://www.endesa.com/es/blog/blog-de-endesa/luz/calcular-consumo-electrico-casa" },
      { publisher: "Iberdrola", title: "Consumo medio de los electrodomésticos", url: "https://www.iberdrola.es/blog/ahorro-energetico/consumo-medio-electrodomesticos" },
      ocuCooking,
      { publisher: "OCU", title: "Características de una freidora de aire de 1.700 W", url: "https://www.ocu.org/electrodomesticos/freidoras/comparador/cosori-dual-blaze-chef-edition/174/110748" },
      { publisher: "Cecotec", title: "Manual del ReadyWarm 1500 Max Ceramic", url: "https://manualslib.mx/manual/895409/Cecotec-Readywarm-1500-Max-Ceramic-White.html?page=32" },
      { publisher: "Maldita.es", title: "Cómo entender las etiquetas de eficiencia energética", url: "https://maldita.es/clima/20240116/etiqueta-eficiencia-energia-electrodomesticos/" },
    ],
    keywords: "calculadora calcular consumo eléctrico electricidad luz kWh vatios cuánto gasta consume aparato electrodoméstico",
    reviewedAt: "2026-12-26",
  },
  {
    slug: "potencia-por-metro-cuadrado",
    name: "Potencia por m²",
    short: "Los vatios o las frigorías que pide tu habitación.",
    title: "Calculadora de potencia por metro cuadrado: calefacción y aire",
    metaTitle: "Calculadora de frigorías y vatios por metro cuadrado",
    description: "Pon los metros de la habitación y calcula cuántos vatios de calefacción o cuántas frigorías de aire acondicionado necesitas, con sol, altura y aislamiento.",
    intro: "Para saber qué calefactor o qué aire acondicionado elegir antes de comprarlo.",
    category: "UtilitiesApplication",
    sections: [
      {
        title: "Cuántos vatios de calefacción hacen falta por m²",
        blocks: [
          { p: "Depende sobre todo de por dónde se escapa el calor. Con el techo a 2,5 metros, estas son las cifras que da Repsol; Leroy Merlin usa unas muy parecidas." },
          {
            table: {
              caption: "Calefacción eléctrica, con el techo a 2,5 m",
              head: ["Aislamiento", "Por m²", "15 m²", "25 m²"],
              rows: [
                ["Bueno", "60 a 80 W", "900 a 1.200 W", "1.500 a 2.000 W"],
                ["Medio", "100 W", "1.500 W", "2.500 W"],
                ["Malo", "120 a 150 W", "1.800 a 2.250 W", "3.000 a 3.750 W"],
              ],
            },
          },
          { p: "En zonas frías sube un poco: hasta un 19 % más en las de invierno más duro. En la costa más templada, hasta un 12 % menos." },
        ],
      },
      {
        title: "Cuántas frigorías hacen falta por m²",
        blocks: [
          { p: "La regla rápida son 100 frigorías por m². La OCU propone una cuenta más ajustada, que es la que hace la calculadora: 45 W por cada metro cúbico, o sea, ancho por largo por alto. Después se corrige:" },
          {
            list: [
              "Mucha sombra: un 10 % menos.",
              "Mucho sol y orientación sur: un 15 % más.",
              "Mucho sol y orientación este u oeste: un 10 % más.",
              "Más de dos personas a menudo: 600 BTU más por cada una de las que pasan de dos.",
              "Si es una cocina: 4.000 BTU más.",
            ],
          },
          {
            table: {
              caption: "Aire acondicionado con el techo a 2,5 m y sol normal",
              head: ["Superficie", "Potencia", "Frigorías"],
              rows: [
                ["10 m²", "1.150 W", "950"],
                ["15 m²", "1.700 W", "1.450"],
                ["20 m²", "2.250 W", "1.950"],
                ["30 m²", "3.400 W", "2.900"],
                ["40 m²", "4.500 W", "3.850"],
              ],
            },
          },
        ],
      },
      {
        title: "Frigorías, kW y BTU: cómo pasar de una a otra",
        blocks: [
          { list: ["1 kW son 860 frigorías por hora.", "1.000 frigorías por hora son 1,163 kW.", "1 frigoría son unos 4 BTU: un equipo de 12.000 BTU tiene unas 3.000 frigorías."] },
          { note: "No confundas la potencia de frío con la que gasta. Un aire acondicionado mueve más calor que la electricidad que consume. Para la factura mira la potencia eléctrica, que es otra y suele ser bastante menor." },
        ],
      },
      {
        title: "Antes de comprar",
        blocks: [
          {
            list: [
              "Un calefactor pequeño sirve para un rato y un sitio pequeño. Para un salón, mejor varios puntos de calor o la calefacción de casa.",
              "Un portátil, o «pingüino», gasta más y hace más ruido que un aire fijo. La OCU lo ve razonable si no puedes hacer obra y lo vas a usar pocos días.",
              "En el baño, busca un calefactor IP21 como mínimo, o mejor IP24, y ponlo a más de un metro de la ducha.",
            ],
          },
        ],
      },
    ],
    faqs: [
      { question: "¿Cuántas frigorías necesito para 20 m²?", answer: "Unas 1.950, que son 2,25 kW, con el techo a 2,5 metros y sol normal. Si da el sol del sur, unas 2.250." },
      { question: "¿Basta un calefactor de 1.500 W para 15 m²?", answer: "Con un aislamiento medio, sí: salen 1.500 W. Con ventanas viejas se queda corto, porque harían falta entre 1.800 y 2.250 W." },
      { question: "¿Es mejor pasarse de potencia?", answer: "Un poco de margen ayuda los días más duros. Mucho no compensa: el aparato cuesta más y no enfría ni calienta mejor la habitación." },
      { question: "¿Vale esta cuenta para toda la casa?", answer: "Es una orientación por habitación. Para una instalación completa hace falta que un profesional mire la casa." },
    ],
    productsTitle: "Calefactores de nuestro catálogo",
    products: [
      { slug: "cecotec-readywarm-1500", why: "1.500 W nominales, según su manual: lo que pide una habitación de unos 15 m² con aislamiento medio." },
      { slug: "calefactor-ceramico-bajo-consumo", why: "Compara la potencia de su ficha de Amazon con la que te da la calculadora." },
    ],
    guides: ["cuanto-consume-un-calefactor", "descuento-real"],
    sources: [
      { publisher: "OCU", title: "Qué potencia de aire acondicionado necesitas", url: "https://www.ocu.org/vivienda-y-energia/aire-acondicionado/consejos/potencia-aire-acondicionado" },
      { publisher: "OCU", title: "Aire acondicionado portátil", url: "https://www.ocu.org/vivienda-y-energia/aire-acondicionado/informe/aire-acondicionado-portatil" },
      { publisher: "Repsol", title: "Cuántas estufas necesito según los metros del piso", url: "https://www.repsol.es/particulares/asesoramiento-consumo/cuantas-estufas-necesito-segun-metros-piso/" },
      { publisher: "Repsol", title: "Frigorías por m²", url: "https://www.repsol.es/particulares/asesoramiento-consumo/frigorias-por-m2/" },
      { publisher: "Leroy Merlin", title: "Cómo elegir calefactores", url: "https://www.leroymerlin.es/ideas-y-consejos/como-elegir/como-elegir-calefactores.html" },
    ],
    keywords: "calculadora calcular potencia metro cuadrado m2 metros vatios frigorías BTU kW calefacción calefactor radiador aire acondicionado",
    reviewedAt: "2026-12-26",
  },
  {
    slug: "amigo-invisible",
    name: "Amigo invisible",
    short: "Sortea quién regala a quién y envíalo por WhatsApp.",
    title: "Sorteo de amigo invisible online",
    metaTitle: "Sorteo de amigo invisible online gratis y sin correo",
    description: "Haz el sorteo del amigo invisible en un minuto: escribe los nombres, separa a las parejas y envía a cada uno su enlace por WhatsApp. Sin registro ni correos.",
    intro: "Escribe los nombres, sortea y manda a cada persona su enlace. Sin registro, sin correos y sin que nos lleguen los nombres.",
    category: "LifestyleApplication",
    sections: [
      {
        title: "Cómo hacer un amigo invisible por WhatsApp",
        blocks: [
          {
            steps: [
              "Escribe los nombres, uno por línea. Si ya tienes la lista en un chat, pégala tal cual.",
              "Si hay parejas que no se deben regalar entre sí, añádelas.",
              "Pon el presupuesto y el día de la entrega, si ya los sabéis.",
              "Pulsa «Sortear» y envía a cada persona su enlace, en un mensaje privado y no en el grupo.",
              "Cada uno abre el suyo y ve a quién le toca regalar.",
            ],
          },
          { note: "Quien organiza también puede jugar: la página no enseña el resultado. Solo tienes que no abrir los enlaces de los demás." },
        ],
      },
      {
        title: "Reglas que conviene acordar antes",
        blocks: [
          {
            list: [
              "Un presupuesto, con mínimo y máximo. Evita que unos se pasen y otros se queden cortos.",
              "La fecha y si os vais a ver o se envía por mensajería.",
              "Si vale regalar algo hecho a mano, de segunda mano o en broma.",
              "Tres ideas o gustos por persona, para quien no la conozca bien.",
              "Que el regalo lleve tique o se pueda cambiar.",
            ],
          },
        ],
      },
      {
        title: "Cómo se reparten los nombres",
        blocks: [
          { p: "El sorteo es al azar y lo hace tu navegador. A nadie le puede tocar su propio nombre ni el de la persona con la que forma pareja, y todos dan y reciben un regalo." },
          { p: "El resultado de cada persona va dentro de su enlace, en una parte que el navegador no envía a nuestro servidor. Por eso no podemos saber quién juega ni recuperar un enlace perdido: guárdalos hasta que todos hayan mirado el suyo." },
        ],
      },
    ],
    faqs: [
      { question: "¿Cuántas personas hacen falta?", answer: "Tres como mínimo, para que haya algo que adivinar, y 50 como máximo." },
      { question: "¿Hay que dar el correo o registrarse?", answer: "No. Ni quien organiza ni quien participa tiene que dejar ningún dato." },
      { question: "¿Qué pasa si alguien pierde su enlace?", answer: "Quien organiza puede enviárselo otra vez mientras no cierre la pestaña del sorteo. Si ya la ha cerrado, está en el mensaje que envió." },
      { question: "¿Y si alguien se apunta tarde?", answer: "Hay que repetir el sorteo y volver a enviar todos los enlaces. Avisa de que los anteriores ya no valen." },
      { question: "¿Es lo mismo que Santa Secreto o amigo secreto?", answer: "Sí. Es el mismo juego con otro nombre." },
    ],
    productsTitle: "Ideas para tu amigo invisible",
    products: [
      { slug: "chillys-switch", why: "Para quien se lleva batidos o bebidas frías: vaso térmico con pajita ancha de acero. Se lava a mano." },
      { slug: "quickstop-family", why: "Para quien disfruta con los juegos de mesa: partidas cortas, de 2 a 7 personas." },
      { slug: "neutrogena-hydro-boost-gel", why: "Para quien se cuida la piel y nota pesadas las cremas: hidratante ligera, en gel." },
      { slug: "cellularline-soporte-movil-coche", why: "Para quien usa el móvil como navegador en el coche." },
      { slug: "joseph-joseph-mandolina-multi-grip", why: "Para quien cocina: corta en láminas iguales. Trae un protector para los dedos." },
      { slug: "soundcore-p31i-anker", why: "Para quien va en transporte público o necesita concentrarse: auriculares con cancelación de ruido." },
    ],
    guides: ["descuento-real", "volumen-seguro-auriculares"],
    sources: [],
    keywords: "sorteo sortear amigo invisible secreto santa regalo regalos Navidad oficina",
    reviewedAt: "2026-12-26",
  },
  {
    slug: "precio-por-unidad",
    name: "Precio por unidad",
    short: "Qué envase sale mejor: por lavado, por rollo, por kilo…",
    title: "Calculadora de precio por unidad, kilo o lavado",
    metaTitle: "Calculadora de precio por unidad, kilo o lavado",
    description: "Compara hasta cuatro envases y descubre cuál sale más barato por lavado, rollo, pastilla, kilo o litro. El formato grande no siempre es el que menos cuesta.",
    intro: "Compara envases de distinto tamaño y mira cuál sale mejor de verdad.",
    category: "ShoppingApplication",
    sections: [
      {
        title: "Cómo se calcula el precio por unidad",
        blocks: [
          { p: "Divide el precio entre la cantidad. Un ejemplo con números inventados: un bidón de 20 € para 100 lavados sale a 0,20 € por lavado; una caja de 9 € con 30 cápsulas, a 0,30 €. El bidón cuesta más del doble y sale más barato." },
          { p: "Para el precio por kilo, divide entre los gramos y multiplica por 1.000. Con los litros es igual, desde los mililitros. La calculadora lo hace sola." },
        ],
      },
      {
        title: "Qué comparar en cada producto",
        blocks: [
          {
            table: {
              caption: "La medida que permite comparar",
              head: ["Producto", "Compara", "Cuidado con"],
              rows: [
                ["Detergente de ropa", "Lavados", "Algunos cuentan los lavados para media carga"],
                ["Lavavajillas", "Pastillas o dosis", "En el gel, el «hasta» es para vajilla poco sucia"],
                ["Papel higiénico", "Rollos, si son iguales", "Las hojas y las capas cambian de una marca a otra"],
                ["Toallitas", "Unidades", "Mira el total, no los paquetes"],
                ["Alimentos", "Kilos o litros", "Usa el peso escurrido si lleva líquido"],
              ],
            },
          },
        ],
      },
      {
        title: "En la etiqueta de la tienda",
        blocks: [
          { p: "Las tiendas tienen que enseñar, además del precio, el precio por unidad de medida: por kilo, litro, metro o unidad. Lo exige el Real Decreto 3423/2000. En las ofertas de segunda unidad se calcula con el total que pagas y todo lo que te llevas." },
          { p: "No siempre está bien puesto. Cuando la OCU lo comprobó, en 2017, casi uno de cada cuatro productos tenía algún fallo que impedía o falseaba la comparación. Si algo no te cuadra, haz la cuenta." },
        ],
      },
    ],
    faqs: [
      { question: "¿El envase grande siempre sale más barato?", answer: "No. A veces el mediano está rebajado y gana. Tampoco compensa si caduca o se estropea antes de que lo termines." },
      { question: "¿Cómo comparo un 3x2 o una segunda unidad rebajada?", answer: "Pon el precio total que pagas y la cantidad total que te llevas. En un 3x2, el precio de dos y la cantidad de tres." },
      { question: "¿Puedo comparar gramos con unidades?", answer: "No entre sí. Usa la misma medida en todos los envases, o el resultado no sirve." },
    ],
    productsTitle: "Envases grandes para comparar",
    products: [
      { slug: "colon-detergente-gel-134-dosis", why: "Gel en formato grande. Compara por lavado." },
      { slug: "ariel-pods-todo-en-1-pack-4", why: "Cápsulas en pack. Suma las de todos los envases." },
      { slug: "finish-ultimate-infinity-shine-100", why: "Lavavajillas en formato grande. Compara por dosis." },
      { slug: "foxy-seda-papel-higienico-30", why: "Papel higiénico en pack. Compara por rollo." },
      { slug: "dodot-pure-aqua-toallitas-1152", why: "Toallitas en caja grande. Compara por unidad." },
    ],
    guides: ["detergente-capsulas-o-gel", "pastillas-lavavajillas-o-gel", "descuento-real"],
    sources: [
      { publisher: "Ministerio de Consumo", title: "Consulta sobre la indicación del precio por unidad de medida", url: "https://dsca.gob.es/sites/consumo.gob.es/files/consumo_masinfo/indicacionPreciosPUM.pdf" },
      { publisher: "OCU", title: "Precios en supermercados: muchos errores", url: "https://www.ocu.org/consumo-familia/supermercados/informe/precios-supermercados" },
      { publisher: "OCU", title: "Las dosis de los detergentes", url: "https://www.ocu.org/vivienda-y-energia/equipamiento-hogar/noticias/dosis-detergentes-gel" },
    ],
    keywords: "calculadora calcular precio por unidad kilo litro lavado dosis comparar envases packs",
    reviewedAt: "2026-12-26",
  },
];

export const toolPath = (tool: Pick<Tool, "slug">) => `${TOOLS_PATH}/${tool.slug}`;
export const toolImagePath = (tool: Pick<Tool, "slug">) => `${toolPath(tool)}/imagen.png`;
export const toolBySlug = (slug: string) => tools.find((t) => t.slug === slug);
export const toolsOfGuide = (guide: string) => tools.filter((t) => t.guides.includes(guide));

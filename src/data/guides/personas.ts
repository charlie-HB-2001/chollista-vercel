import type { Guide } from "./types";

export const peopleGuides: Guide[] = [
  {
    slug: "juguetes-seguros",
    title: "Cómo elegir un juguete seguro: edad, marcado CE y etiqueta",
    metaTitle: "Juguetes seguros: qué mirar antes de regalar",
    description: "Qué significa de verdad el marcado CE, dónde ver la edad recomendada al comprar por internet y qué revisar en juguetes con pilas o piezas pequeñas.",
    group: "ninos-familia",
    answer:
      "Mira tres cosas: la edad recomendada, el marcado CE y los datos del fabricante o importador con instrucciones en castellano. Si es para un menor de tres años, descarta los que lleven la advertencia de no aptos para esa edad: suele ser por piezas pequeñas.",
    sections: [
      {
        title: "Qué tiene que llevar la etiqueta",
        blocks: [
          {
            list: [
              "Marcado CE.",
              "Nombre o marca, modelo o lote y dirección del fabricante o del importador.",
              "Instrucciones y advertencias en castellano, visibles y legibles.",
              "La edad, si el juguete no es para todos los niños. Los que son peligrosos para menores de 36 meses deben avisarlo con texto o con un pictograma.",
            ],
          },
          { p: "El marcado CE no es un premio de calidad ni quiere decir que una administración lo haya revisado. Es la declaración del fabricante de que cumple los requisitos de seguridad. Que falte sí es motivo para no comprarlo." },
        ],
      },
      {
        title: "Al comprar por internet",
        blocks: [
          { p: "La edad mínima o máxima tiene que verse antes de terminar la compra. Si no la encuentras, busca otro vendedor. Cuando llegue el paquete, comprueba la etiqueta antes de envolverlo." },
          { p: "Tienes 14 días para devolver una compra a distancia. Si es un regalo adelantado, cuenta los días desde que lo recibes, no desde que se abre. Lo explicamos en [cómo saber si un descuento es real](/guias/descuento-real)." },
        ],
      },
      {
        title: "Qué revisar según el juguete",
        blocks: [
          {
            table: {
              caption: "Comprobaciones por tipo de juguete",
              head: ["Tipo", "Qué comprobar"],
              rows: [
                ["Con pilas", "Que el compartimento se cierre y haga falta una herramienta para abrirlo"],
                ["Con piezas pequeñas", "Que no haya hermanos menores de tres años que puedan cogerlas"],
                ["Peluches", "Que ojos, nariz y costuras estén firmes"],
                ["Plastilina y manualidades", "La edad mínima y si pide la vigilancia de un adulto"],
              ],
            },
          },
        ],
      },
      {
        title: "Cuidado con las pilas de botón",
        blocks: [
          { p: "Si un niño se traga una, puede causarle quemaduras graves en el esófago en menos de dos horas. Revisa que la tapa esté bien cerrada, y guarda las de repuesto y las gastadas fuera de su alcance." },
          { note: "Si crees que se ha tragado una, ve a urgencias cuanto antes aunque parezca estar bien. Hasta que lo vea un médico, no le des de comer ni de beber ni le provoques el vómito." },
        ],
      },
      {
        title: "Antes de dárselo",
        blocks: [
          { p: "Retira bolsas, bridas y plásticos del embalaje, y guarda la etiqueta y las instrucciones. Si algo se rompe y deja piezas sueltas o bordes, retíralo." },
          { p: "Si crees que un juguete es peligroso, puedes avisar a la oficina de consumo de tu ayuntamiento o de tu comunidad autónoma." },
        ],
      },
    ],
    products: [
      { slug: "play-doh-pack-24-botes", why: "Plastilina para manualidades. Mira la edad mínima en la ficha." },
      { slug: "quickstop-family", why: "Juego de mesa familiar. Comprueba edad y número de jugadores." },
      { slug: "little-live-pets-monito-mango", why: "Interactivo y con sonidos. Revisa la edad y las pilas que usa." },
      { slug: "cookeez-makery-pancake-treatz", why: "Juguete con sorpresa. Mira la edad recomendada antes de regalarlo." },
    ],
    sources: [
      { publisher: "Comunidad de Madrid", title: "Normas de seguridad para los juguetes", url: "https://www.comunidad.madrid/consumo/normas-seguridad-juguetes" },
      { publisher: "Asociación Española de Pediatría", title: "Peligro de la ingesta de pilas de botón", url: "https://enfamilia.aeped.es/prevencion/peligro-ingesta-pilas-boton" },
      { publisher: "OCU", title: "Pilas de botón: peligro para los niños", url: "https://www.ocu.org/consumo-familia/bebes/noticias/pilas-boton" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Derecho a devolver las compras realizadas a distancia", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/FOLLETO_DERECHO_DESISTIMIENTO_JULIO_2026.pdf" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "recortadora-cuchilla-o-cabezales",
    title: "OneBlade 360 o recortadora con cabezales: en qué se diferencian",
    metaTitle: "OneBlade 360 o Braun Series 5: diferencias",
    description: "Comparación con datos de los fabricantes: longitudes, autonomía, carga y recambios de la Philips OneBlade 360 y la Braun todo en uno Series 5.",
    group: "cuidado-personal",
    answer:
      "La OneBlade 360 es una herramienta para barba corta y contornos, con una cuchilla que hay que cambiar cada cuatro meses. La Braun Series 5 cubre barba, pelo y cuerpo, con más longitudes y más autonomía. Si solo te arreglas la barba, basta la primera; si también te cortas el pelo, la segunda.",
    sections: [
      {
        title: "Los datos, uno al lado del otro",
        blocks: [
          {
            table: {
              caption: "Datos publicados por Philips (modelo QP2824/31) y Braun (modelo AIO5565)",
              head: ["", "OneBlade 360 cara y cuerpo", "Braun todo en uno Series 5"],
              rows: [
                ["Pensada para", "Barba corta, contornos y cuerpo", "Barba, pelo y cuerpo"],
                ["Longitudes", "Peines de 1, 3 y 5 mm", "14 ajustes, de 0,5 a 21 mm"],
                ["Autonomía", "45 minutos", "Hasta 120 minutos"],
                ["Batería", "NiMH, unas 8 horas de carga", "Iones de litio"],
                ["Bajo la ducha", "Sí", "Sí"],
                ["Recambio", "Cuchilla cada 4 meses, según Philips", "Braun no indica un plazo en su ficha"],
              ],
            },
          },
          { p: "Son datos de los fabricantes. No hemos probado ninguna de las dos." },
        ],
      },
      {
        title: "Cuándo encaja la cuchilla única",
        blocks: [
          { p: "Va bien si llevas barba de pocos días, repasas contornos y quieres un solo aparato pequeño. No sirve para cortarte el pelo a varias longitudes." },
          { p: "Suma el recambio a la cuenta: con el plazo que da Philips, son unas tres cuchillas al año si la usas con frecuencia. Mira su precio antes de decidir. El adaptador de corriente tampoco viene incluido: se carga por USB-A." },
        ],
      },
      {
        title: "Cuándo encajan los cabezales",
        blocks: [
          { p: "Con longitudes de hasta 21 mm puedes cortarte el pelo, además de la barba. Los 120 minutos dan para varias sesiones. A cambio, hay más piezas que guardar, limpiar y no perder." },
        ],
      },
      {
        title: "Antes de comprar cualquiera de las dos",
        blocks: [
          {
            list: [
              "Comprueba el modelo exacto: con el mismo nombre se venden cajas con distintos accesorios.",
              "Mira cuánto cuestan las cuchillas o los cabezales de recambio y si se encuentran con facilidad.",
              "Piensa qué longitud usas ahora. Si pasas de 5 mm, la OneBlade de esta caja se queda corta.",
              "Una vez abiertos, estos productos pueden quedar fuera de la devolución por higiene.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "philips-oneblade-360", why: "Para barba corta y contornos. Suma el precio de las cuchillas de recambio." },
      { slug: "braun-recortadora-todo-en-uno-series-5", why: "Para barba, pelo y cuerpo, con 14 longitudes." },
    ],
    sources: [
      { publisher: "Philips", title: "OneBlade 360 cara y cuerpo, QP2824/31", url: "https://www.philips.co.uk/shop/UK_Loyaltyshop/personal-care/oneblade-trim-edge-and-shave/oneblade-360-face-plus-body/p/QP2824_31" },
      { publisher: "Braun", title: "Recortadora todo en uno Series 5 AIO5565", url: "https://es.braun.com/es-es/male-grooming/stylers-and-trimmers/all-in-one-trimmers/all-in-one-series-5-aio5565" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Derecho a devolver las compras realizadas a distancia", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/FOLLETO_DERECHO_DESISTIMIENTO_JULIO_2026.pdf" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "etiqueta-cosmeticos",
    title: "Cómo leer la etiqueta de una crema o un sérum",
    metaTitle: "Etiqueta de cosméticos: PAO, caducidad e ingredientes",
    description: "Qué significan el tarro abierto con un número, el reloj de arena y la lista de ingredientes, y qué datos debe llevar un cosmético en España.",
    group: "belleza",
    answer:
      "El dibujo de un tarro abierto con «12M» indica los meses que el producto es seguro después de abrirlo. El reloj de arena acompaña a la fecha de duración mínima. Si no aparece la empresa responsable en la Unión Europea ni la lista de ingredientes, no lo compres.",
    sections: [
      {
        title: "Los símbolos",
        blocks: [
          {
            table: {
              caption: "Qué significan los símbolos más comunes",
              head: ["Símbolo", "Significado"],
              rows: [
                ["Tarro abierto con un número y una M", "Meses que se puede usar con seguridad una vez abierto. Se conoce como PAO"],
                ["Reloj de arena con una fecha", "Fecha de duración mínima. La llevan los que duran menos de 30 meses"],
                ["Mano sobre un libro", "Hay más información en un prospecto o una etiqueta aparte"],
              ],
            },
          },
          { p: "El tarro cuenta desde que lo abres, así que apunta la fecha en la base con un rotulador. Es la forma más fácil de no tener que adivinarlo." },
        ],
      },
      {
        title: "Lo que tiene que llevar siempre",
        blocks: [
          { p: "La Agencia Española de Medicamentos y Productos Sanitarios (AEMPS) explica qué datos son obligatorios:" },
          {
            list: [
              "Nombre y dirección de la empresa responsable en la Unión Europea.",
              "País de origen, si se ha fabricado fuera de la Unión.",
              "Cantidad de producto.",
              "Fecha de duración mínima o plazo después de abrirlo.",
              "Precauciones de uso y número de lote.",
              "Para qué sirve, si no queda claro por su aspecto.",
              "Lista de ingredientes con sus nombres internacionales (INCI).",
            ],
          },
          { p: "La cantidad, la fecha, las precauciones y la función deben estar en español. Vale también para la cosmética coreana que se vende aquí: busca la etiqueta añadida por el importador." },
        ],
      },
      {
        title: "Qué te dice la lista de ingredientes",
        blocks: [
          { p: "Los ingredientes aparecen con el mismo nombre en todas las marcas, así que puedes compararlas. El ácido hialurónico suele figurar como Sodium Hyaluronate; la vitamina C, como Ascorbic Acid o uno de sus derivados; el colágeno, como Hydrolyzed Collagen o Soluble Collagen." },
          { p: "Si te sientan mal los perfumes, busca sustancias como Limonene, Linalool o Geraniol. Desde agosto de 2026, la Unión Europea obliga a nombrar 81 alérgenos de fragancias cuando superan una cantidad mínima; antes eran 24. Lo que ya estaba a la venta puede seguir con la etiqueta anterior hasta el 31 de julio de 2028, así que durante un tiempo una lista más corta no significa que no los lleve." },
          { p: "Si eres alérgico a algo, esta lista es lo primero que debes leer, no el frontal del envase. Ante una reacción, deja de usarlo y consulta a un médico o a un farmacéutico." },
        ],
      },
      {
        title: "Al comprar por internet",
        blocks: [
          {
            list: [
              "Comprueba quién lo vende, no solo quién lo envía.",
              "Mira que las fotos enseñen la etiqueta o que la ficha incluya los ingredientes.",
              "Al recibirlo, revisa que el precinto esté intacto. Si lo rompes, puedes perder el derecho a devolverlo por higiene.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "loreal-revitalift-filler-serum", why: "Sérum con ácido hialurónico." },
      { slug: "neutrogena-hydro-boost-gel", why: "Hidratante en gel." },
      { slug: "mizon-crema-facial-colageno", why: "Cosmética coreana: comprueba la etiqueta del importador." },
    ],
    sources: [
      { publisher: "AEMPS", title: "Garantías sanitarias de los productos cosméticos", url: "https://www.aemps.gob.es/cosmeticos/garantias-sanitarias-de-los-productos-cosmeticos/garantias-sanitarias/" },
      { publisher: "AEMPS", title: "La Unión Europea amplía a 81 los alérgenos de fragancias que deben etiquetarse", url: "https://www.aemps.gob.es/informa/la-aemps-informa-de-que-la-ue-amplia-a-81-el-numero-de-alergenos-de-fragancias-que-deberan-etiquetarse-en-el-listado-de-ingredientes-de-cosmeticos" },
      { publisher: "Consumer", title: "Por qué verás más ingredientes en las etiquetas de los cosméticos", url: "https://www.consumer.es/salud/por-que-ahora-veras-muchos-mas-ingredientes-etiquetas-cosmeticos" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Derecho a devolver las compras realizadas a distancia", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/FOLLETO_DERECHO_DESISTIMIENTO_JULIO_2026.pdf" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "descuento-real",
    title: "Cómo saber si un descuento es real y qué derechos tienes al comprar por internet",
    metaTitle: "Cómo saber si un descuento es real: la regla de 30 días",
    description: "Qué precio tachado permite la ley, cómo comprobar una rebaja en un minuto y cuántos días tienes para devolver lo que compras por internet.",
    group: null,
    answer:
      "El precio tachado tiene que ser el más bajo que tuvo ese producto en los 30 días anteriores a la rebaja. Si solo pone un porcentaje y no el precio anterior, no puedes comprobarlo. Y aunque la oferta sea buena, tienes 14 días para arrepentirte de una compra por internet.",
    sections: [
      {
        title: "Lo que dice la ley sobre el precio tachado",
        blocks: [
          { p: "La Ley de Ordenación del Comercio Minorista, en su artículo 20, obliga a enseñar el precio anterior junto al rebajado. Ese precio anterior es el menor que se haya aplicado al mismo producto en los 30 días previos." },
          { p: "Subir el precio unos días para bajarlo después es una falsa rebaja. El Ministerio de Consumo ya ha multado a grandes tiendas por internet por ello, y las sanciones pueden llegar a 100.000 euros o superar esa cifra según el beneficio obtenido." },
        ],
      },
      {
        title: "Comprueba una oferta en un minuto",
        blocks: [
          {
            steps: [
              "Busca el precio anterior en euros, no solo el porcentaje.",
              "Haz la cuenta: resta el precio actual al anterior, divide entre el anterior y multiplica por 100.",
              "Mira el mismo modelo en otras dos tiendas. Comprueba la referencia exacta, no solo el nombre.",
              "Suma el envío. El precio total, con impuestos, tiene que aparecer antes de pagar.",
              "Mira quién vende. En una tienda con vendedores externos, las condiciones pueden cambiar de uno a otro.",
            ],
          },
          { p: "Por ejemplo, de 40 € a 30 € la rebaja es del 25 %: 10 entre 40, por 100." },
          { note: "Desconfía de las cuentas atrás y de los «quedan 2». La falsa urgencia es una de las prácticas que vigilan las autoridades de consumo." },
        ],
      },
      {
        title: "Tus derechos después de comprar",
        blocks: [
          {
            table: {
              caption: "Compras a distancia, según el Centro Europeo del Consumidor en España",
              head: ["Derecho", "Plazo", "A tener en cuenta"],
              rows: [
                ["Desistimiento: devolver sin dar motivos", "14 días naturales desde que lo recibes, y otros 14 para enviarlo", "La devolución la pagas tú, salvo que la tienda la asuma o no te haya avisado"],
                ["Reembolso", "14 días naturales desde que comunicas que desistes", "Sin retener gastos y por el mismo medio de pago"],
                ["Garantía legal de un producto nuevo", "3 años", "También en productos rebajados"],
              ],
            },
          },
          { p: "Hay excepciones al desistimiento: lo hecho a medida, lo que caduca pronto y lo precintado por higiene o salud si lo has abierto. Muchas tiendas dan plazos más largos por su cuenta: mira sus condiciones." },
        ],
      },
      {
        title: "En las rebajas de enero",
        blocks: [
          { p: "Cada comercio elige cuándo empiezan y acaban las suyas, y tiene que ponerlo a la vista. Enero y julio son los meses habituales, pero no hay una fecha común." },
          {
            list: [
              "En una tienda física, si el producto está bien, no tienen obligación de aceptar la devolución. Pregunta antes de pagar si admiten cambios, en qué plazo y si devuelven el dinero o dan un vale.",
              "Por internet, los 14 días para arrepentirte son los mismos que el resto del año.",
              "Si sale defectuoso, puedes reclamar igual que con un producto sin rebajar: la calidad y el servicio posventa tienen que ser los mismos.",
              "Guarda el tique o la factura, y las condiciones de devolución si te las dan por escrito.",
            ],
          },
        ],
      },
      {
        title: "Cómo lo hacemos en Chollista",
        blocks: [
          { p: "Solo enseñamos un precio anterior o un descuento si los hemos obtenido de Amazon en las últimas 24 horas. Si no los tenemos, no ponemos ninguno y te pedimos que mires el precio en la ficha. En [Chollos](/chollos) verás la fecha en que publicamos cada oferta, y en [transparencia](/transparencia), cómo ganamos dinero." },
        ],
      },
    ],
    products: [],
    sources: [
      { publisher: "Centro Europeo del Consumidor en España", title: "Recomendaciones para comprar en rebajas (enero de 2026)", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/NI_Rebajas_Invierno_14_01_2026.pdf" },
      { publisher: "Comunidad de Madrid", title: "Rebajas: consejos para comprar con garantías", url: "https://www.comunidad.madrid/consumo/rebajas-consejos-comprar-garantias" },
      { publisher: "Ministerio de Consumo", title: "Primeras sanciones por falsas rebajas", url: "https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/derechos-sociales-consumo-agenda-2030/paginas/2024/030724-sanciones-falsas-rebajas.aspx" },
      { publisher: "Ministerio de Consumo", title: "Expediente por posibles rebajas engañosas", url: "https://www.dsca.gob.es/es/comunicacion/notas-prensa/consumo-abre-expediente-sancionador-grandes-operadores-comercio" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Consejos para compras en Black Friday", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/NI_Black_Friday_21_11_2025.pdf" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Derecho a devolver las compras realizadas a distancia", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/FOLLETO_DERECHO_DESISTIMIENTO_JULIO_2026.pdf" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
];

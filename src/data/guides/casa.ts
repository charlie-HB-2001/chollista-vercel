import type { Guide } from "./types";

export const homeGuides: Guide[] = [
  {
    slug: "cuanto-consume-un-calefactor",
    title: "Cuánto consume un calefactor eléctrico y qué hay de cierto en «bajo consumo»",
    metaTitle: "Cuánto consume un calefactor eléctrico por hora",
    description: "La cuenta para saber lo que gasta tu calefactor, por qué «bajo consumo» no significa más calor por menos dinero y cuándo compensa usar uno.",
    group: "hogar",
    answer:
      "Un calefactor de 1.500 W gasta 1,5 kWh por cada hora a máxima potencia. Multiplícalo por el precio del kWh de tu factura y tendrás el coste. Los de «bajo consumo» no calientan más con la misma electricidad: gastan menos porque tienen menos potencia o porque se apagan solos a ratos.",
    sections: [
      {
        title: "Calcula lo que gasta el tuyo",
        blocks: [
          { p: "Divide los vatios entre 1.000 y multiplica por las horas. El resultado son los kWh, que es lo que aparece en la factura. Si prefieres no hacer la cuenta, usa la [calculadora de consumo](/herramientas/consumo-electrico)." },
          {
            table: {
              caption: "Consumo funcionando sin parar a esa potencia",
              head: ["Potencia", "1 hora", "4 horas al día durante 30 días"],
              rows: [
                ["500 W", "0,5 kWh", "60 kWh"],
                ["1.000 W", "1 kWh", "120 kWh"],
                ["1.500 W", "1,5 kWh", "180 kWh"],
                ["2.000 W", "2 kWh", "240 kWh"],
              ],
            },
          },
          { p: "Para pasarlo a euros, multiplica por tu precio. Con un kWh a 0,15 €, un ejemplo y no tu tarifa, 180 kWh serían 27 €. Si el termostato para el aparato a ratos, el gasto real será menor." },
        ],
      },
      {
        title: "¿Existe el calefactor de bajo consumo?",
        blocks: [
          { p: "Según la OCU, calefactores, convectores, radiadores y estufas eléctricas tienen todos un rendimiento cercano al 100 %: convierten en calor casi toda la electricidad. Con la misma energía, dan el mismo calor." },
          { p: "Lo que cambia es cómo lo reparten. Un calefactor de aire calienta rápido y deja de hacerlo al apagarlo. Un radiador de aceite tarda más, pero sigue templando un rato." },
          { p: "El aparato que sí da más calor por kWh es la bomba de calor, como la de un aire acondicionado con función de calor: unos 4 kWh de calor por cada kWh de electricidad. Si tienes uno en esa habitación, prueba primero con él." },
        ],
      },
      {
        title: "Cuándo tiene sentido",
        blocks: [
          {
            list: [
              "Para un rato y un sitio pequeño: el baño antes de la ducha o un despacho.",
              "Para no encender toda la calefacción por una sola habitación.",
              "No para calentar la casa entera cada día: ahí es la opción cara.",
            ],
          },
        ],
      },
      {
        title: "Qué mirar al comprarlo",
        blocks: [
          {
            list: [
              "Termostato, para que pare al llegar a la temperatura.",
              "Varios niveles de potencia.",
              "Apagado automático si se vuelca y protección contra sobrecalentamiento.",
              "El ruido, si va a estar en un dormitorio o un despacho.",
            ],
          },
        ],
      },
      {
        title: "Cómo usarlo sin riesgo",
        blocks: [
          {
            list: [
              "Deja al menos un metro libre hasta cortinas, muebles y ropa.",
              "Enchúfalo directamente a la pared, no a una regleta.",
              "No lo cubras ni seques ropa encima.",
              "No duermas con él encendido.",
              "En el baño, a un metro como mínimo de la bañera o la ducha, y sin tocarlo mojado.",
              "Si el cable o el enchufe están ennegrecidos, deja de usarlo.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "cecotec-readywarm-1500", why: "1.500 W nominales, según su manual: 1,5 kWh por hora al máximo. Tiene termostato y se apaga si se vuelca." },
      { slug: "calefactor-ceramico-bajo-consumo", why: "Mira su potencia real en la ficha: es la que marca lo que calienta y lo que gasta." },
    ],
    sources: [
      { publisher: "OCU", title: "La mejor opción para calentar tu casa", url: "https://www.ocu.org/vivienda-y-energia/calefaccion/consejos/mejor-opcion-para-calefaccion" },
      { publisher: "Consumer (Fundación Eroski)", title: "¿Tu calefactor eléctrico es peligroso?", url: "https://www.consumer.es/economia-domestica/sociedad-consumo/tu-calefactor-electrico-es-peligroso.html" },
      { publisher: "Comunidad de Madrid", title: "Campaña Calor Seguro", url: "https://www.comunidad.madrid/seguridad-emergencias-asem-112/campana-calor-seguro" },
      { publisher: "Cecotec", title: "Manual del ReadyWarm 1500 Max Ceramic", url: "https://manualslib.mx/manual/895409/Cecotec-Readywarm-1500-Max-Ceramic-White.html?page=32" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "detergente-capsulas-o-gel",
    title: "Detergente en cápsulas, gel o polvo: cuál sale mejor y cuánto echar",
    metaTitle: "Detergente en cápsulas, gel o polvo: cuál elegir",
    description: "Diferencias entre cápsulas, gel y polvo, cómo comparar el precio por lavado y por qué echar más detergente no lava mejor.",
    group: "hogar",
    answer:
      "El gel y el polvo cuestan casi lo mismo por lavado; las cápsulas, alrededor de un 80 % más, según la OCU. El gel se ajusta mejor a cada colada y el polvo mantiene mejor el blanco. Echar más de lo que indica la etiqueta no quita más manchas.",
    sections: [
      {
        title: "Las diferencias, de un vistazo",
        blocks: [
          {
            table: {
              caption: "Según la guía de detergentes de la OCU",
              head: ["Formato", "A favor", "En contra"],
              rows: [
                ["Gel o líquido", "Se disuelve a cualquier temperatura, cuida los colores y puedes ajustar la dosis", "Es fácil pasarse si no usas el tapón medidor"],
                ["Polvo", "El mejor para mantener el blanco y el más barato por dosis", "Deja marcas si echas de más y se apelmaza con la humedad"],
                ["Cápsulas", "No hay que medir", "Dosis fija, más caras, y la película puede dejar restos en ciclos cortos o fríos"],
              ],
            },
          },
        ],
      },
      {
        title: "Compara por lavado, no por envase",
        blocks: [
          { p: "Divide el precio entre el número de lavados, o deja que lo haga la [calculadora de envases](/herramientas/precio-por-unidad). Un ejemplo con números inventados: un bidón de 20 € para 100 lavados sale a 0,20 € por lavado; una caja de 9 € con 30 cápsulas, a 0,30 €." },
          { p: "Fíjate también en para qué carga están calculadas las dosis. La OCU ha encontrado algún detergente que las cuenta para 2,5 kg de ropa, media lavadora. Con una carga normal, de 4 a 5 kg, salen menos lavados de los anunciados." },
        ],
      },
      {
        title: "Cuánta dosis necesitas",
        blocks: [
          {
            list: [
              "Parte de la dosis de la etiqueta para suciedad media.",
              "Reduce si la ropa está poco sucia o la carga es pequeña.",
              "Sube solo si el agua de tu zona es dura o la ropa está muy sucia.",
              "Con una mancha difícil, pon un poco de gel sobre ella antes de lavar en lugar de doblar la dosis.",
            ],
          },
          { p: "Las cápsulas están pensadas para una carga media, suciedad media y agua no muy dura. Fuera de ahí, te sobrará o te faltará." },
        ],
      },
      {
        title: "Si hay niños en casa",
        blocks: [
          { p: "Las cápsulas son lo que más cuidado pide. La Asociación Española de Pediatría avisa de que son muy tóxicas: parecen golosinas, y la película se deshace con la saliva." },
          {
            list: [
              "Guárdalas cerradas, en alto y en su envase original.",
              "Ciérralas justo después de coger una. No las dejes sobre la lavadora.",
              "Si un niño muerde una, retírale los restos de la boca. No provoques el vómito ni le des leche.",
              "Llama al Servicio de Información Toxicológica, 915 620 420, a cualquier hora. Si está grave, al 112.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "colon-detergente-gel-134-dosis", why: "Gel en formato grande. Divide el precio entre las dosis de tu tipo de colada, no solo entre las anunciadas." },
      { slug: "ariel-pods-todo-en-1-pack-4", why: "Cápsulas. Compara el precio por lavado y guárdalas fuera del alcance de los niños." },
    ],
    sources: [
      { publisher: "OCU", title: "Cómo elegir detergente para lavadoras", url: "https://www.ocu.org/electrodomesticos/detergentes-lavadora/como-elegir" },
      { publisher: "OCU", title: "Las dosis de los detergentes", url: "https://www.ocu.org/vivienda-y-energia/equipamiento-hogar/noticias/dosis-detergentes-gel" },
      { publisher: "Asociación Española de Pediatría", title: "Cápsulas de detergente: atractivas y peligrosas", url: "https://enfamilia.aeped.es/printpdf/prevencion/capsulas-detergente-atractivas-peligrosas" },
      { publisher: "Instituto Nacional de Toxicología", title: "Prevención de intoxicaciones en niños", url: "https://www.mjusticia.gob.es/es/institucional/organismos/instituto-nacional/servicios/servicio-informacion/prevencion-intoxicaciones/ninos" },
      { publisher: "Instituto Nacional de Toxicología", title: "Servicio de Información Toxicológica", url: "https://www.mjusticia.gob.es/es/institucional/organismos/instituto-nacional/servicios/servicio-informacion/servicio-informacion1" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "robot-aspirador-o-escoba",
    title: "Robot aspirador, escoba sin cable o aspiradora de mano: cuál te conviene",
    metaTitle: "Robot aspirador o escoba sin cable: cuál elegir",
    description: "Para qué sirve cada tipo de aspiradora, qué no hace bien un robot y qué datos de la ficha ayudan a elegir. Con criterios de la OCU.",
    group: "hogar",
    answer:
      "El robot mantiene el suelo limpio entre limpiezas, pero no sustituye a una aspiradora: no llega a sofás, cortinas ni huecos, y con las alfombras no va bien. La escoba sin cable es la más versátil si solo vas a tener una. La de mano es un complemento para el coche, el sofá y las migas.",
    sections: [
      {
        title: "Qué hace bien cada una",
        blocks: [
          {
            table: {
              caption: "Comparación por uso",
              head: ["Tipo", "Va bien para", "Se queda corta en"],
              rows: [
                ["Robot", "Pelos, migas y polvo del día a día en suelo duro", "Alfombras, tapicerías, escaleras y rincones"],
                ["Escoba sin cable", "Pasadas rápidas por toda la casa", "Casas grandes de una vez: la batería limita"],
                ["De mano", "Coche, sofá, cajones y migas", "Suelos"],
              ],
            },
          },
        ],
      },
      {
        title: "Si te decides por un robot",
        blocks: [
          {
            list: [
              "Navegación: los de movimiento aleatorio son más baratos y rinden peor en habitaciones grandes. Los que usan láser, cámara o giroscopio saben por dónde han pasado.",
              "Fregado: los hay que friegan suelos duros como la baldosa. Otros solo pasan una mopa húmeda.",
              "Recarga: casi todos vuelven solos a la base, pero tardan entre dos y casi cinco horas en cargarse.",
              "Mascotas: hace un trabajo aceptable, pero la OCU no lo considera el más indicado por su poca potencia. Limpia a menudo los cepillos, donde se enreda el pelo.",
              "Alergias: busca un filtro HEPA.",
            ],
          },
          { p: "Antes de comprarlo, mira tu suelo. Con muchos cables, flecos o escalones entre habitaciones, trabajará menos solo de lo que esperas." },
        ],
      },
      {
        title: "Si prefieres una escoba sin cable",
        blocks: [
          { p: "En los modelos que analizó la OCU, la batería duraba entre 8 y casi 45 minutos a máxima potencia. A potencia baja dura más. Piensa cuánto tardas en pasar la aspiradora y busca el dato a máxima potencia, no solo el del modo eco." },
          { p: "El peso cuenta tanto como la fuerza: la vas a sostener con una mano." },
        ],
      },
      {
        title: "Por qué los pascales no lo dicen todo",
        blocks: [
          { p: "Las fichas presumen de pascales (Pa) o kilopascales (kPa), que miden la depresión que crea el motor. 30 kPa son 30.000 Pa. Pero la limpieza también depende del caudal de aire, de la boquilla y del cepillo. La OCU mide la potencia real en vatios de succión y advierte de que el diseño de las boquillas influye en el resultado." },
          { p: "Usa los pascales para comparar aparatos del mismo tipo, no un robot con una escoba." },
        ],
      },
    ],
    products: [
      { slug: "lefant-m1", why: "Robot que aspira y friega. Para mantener el suelo entre limpiezas." },
      { slug: "syntecno-aspiradora-sin-cable", why: "Escoba sin cable. Comprueba cuánto dura la batería a máxima potencia." },
      { slug: "piarhlie-aspiradora-de-mano", why: "De mano, para el coche, el sofá y las migas." },
    ],
    sources: [
      { publisher: "OCU", title: "Cómo elegir un robot aspirador", url: "https://www.ocu.org/electrodomesticos/robot-aspirador/como-elegir" },
      { publisher: "OCU", title: "Aspiradores escoba sin cable", url: "https://www.ocu.org/electrodomesticos/aspirador/noticias/mejores-aspiradores-escoba" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "descongelar-alimentos",
    title: "Cómo descongelar alimentos sin riesgo (y qué pasa con las tablas de descongelar)",
    metaTitle: "Cómo descongelar alimentos: nevera, microondas o tabla",
    description: "La forma recomendada por la agencia de seguridad alimentaria, qué hacer si tienes prisa, si se puede volver a congelar y qué pensar de las tablas.",
    group: "cocina",
    answer:
      "Lo más seguro es la nevera: pasa el alimento del congelador a la parte más fría al menos 12 horas antes, sobre una bandeja que recoja el líquido. Con prisa, el microondas a baja potencia, y a cocinar enseguida. Dejarlo sobre la encimera no se recomienda.",
    sections: [
      {
        title: "En la nevera, si puedes esperar",
        blocks: [
          {
            steps: [
              "Pásalo del congelador a la nevera la noche anterior, con 12 horas como mínimo.",
              "Ponlo en la zona más fría, dentro de un recipiente o sobre una bandeja, para que el líquido no caiga en otros alimentos.",
              "Cocínalo o cómelo lo antes posible.",
            ],
          },
        ],
      },
      {
        title: "En el microondas, si tienes prisa",
        blocks: [
          {
            steps: [
              "Usa la potencia más baja o la función de descongelar.",
              "Corta en trozos pequeños y repártelos por el plato.",
              "Gira y remueve varias veces: no se descongela por igual.",
              "Cocínalo inmediatamente. Alguna parte ya habrá empezado a calentarse.",
            ],
          },
        ],
      },
      {
        title: "Por qué no en la encimera",
        blocks: [
          { p: "Congelar no mata los microbios, solo los detiene. Entre 5 y 65 °C se multiplican con más rapidez, y por fuera el alimento llega a esa temperatura mucho antes que por dentro. La Agencia Española de Seguridad Alimentaria y Nutrición (AESAN) solo lo admite si lo indica el fabricante en la etiqueta." },
        ],
      },
      {
        title: "¿Y las tablas de descongelación rápida?",
        blocks: [
          { p: "Son planchas de metal que pasan el calor de la habitación al alimento. Aceleran el proceso, sobre todo con piezas finas, pero sigue siendo descongelar a temperatura ambiente. Las recomendaciones de AESAN no las mencionan como alternativa." },
          { p: "Si usas una, que sea con filetes finos, dándoles la vuelta, sin alejarte y cocinándolos en cuanto estén. Para piezas gruesas, pollo entero o carne picada en bloque, usa la nevera." },
        ],
      },
      {
        title: "Dudas habituales",
        blocks: [
          {
            list: [
              "¿Se puede volver a congelar? No, salvo que antes lo cocines a más de 70 °C durante al menos dos minutos.",
              "¿Se puede cocinar congelado? Solo si lo dice la etiqueta, como pasa con muchas verduras y hamburguesas.",
              "¿A qué temperatura debe estar el congelador? A −18 °C o menos.",
              "¿Cómo congelo para descongelar mejor? En raciones pequeñas, en envases cerrados y con la fecha escrita.",
            ],
          },
        ],
      },
    ],
    products: [{ slug: "innovagoods-tabla-descongelacion", why: "Solo para piezas finas que vayas a cocinar al momento. No sustituye a la nevera." }],
    sources: [
      { publisher: "AESAN", title: "¿Congelas y descongelas los alimentos de forma segura en casa?", url: "https://www.aesan.gob.es/dam/jcr:38a8f1b3-25dc-40b6-a831-90a04ae3d03f/congelar_descongelar.pdf" },
      { publisher: "Maldita Ciencia", title: "Por qué no debemos descongelar un alimento a temperatura ambiente", url: "https://maldita.es/malditaciencia/20260306/nevera-encimera-descongelar-alimento-temperatura-ambiente/" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
];

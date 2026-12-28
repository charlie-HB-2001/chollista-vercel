import type { Guide } from "./types";

/** Guías de uso: cuidar, mantener y usar bien lo que ya se tiene en casa. */
export const dailyGuides: Guide[] = [
  {
    slug: "volumen-seguro-auriculares",
    title: "A qué volumen usar los auriculares sin dañar el oído",
    metaTitle: "Volumen seguro de los auriculares, según la OMS",
    description: "Cuántas horas a la semana puedes usar auriculares según los decibelios, por qué ayuda la cancelación de ruido y qué señales no debes ignorar.",
    group: "tecnologia",
    answer:
      "Como regla rápida, no pases del 60 % del volumen máximo. A 80 decibelios, la Organización Mundial de la Salud (OMS) considera seguras hasta 40 horas a la semana; a 90, solo 4. Unos auriculares que aíslen bien ayudan porque no necesitas subirlo.",
    sections: [
      {
        title: "Cuánto tiempo aguanta el oído",
        blocks: [
          { p: "Lo que daña no es solo el volumen, sino el volumen por el tiempo. Cada pocos decibelios de más, el margen se reduce mucho:" },
          {
            table: {
              caption: "Tiempo máximo seguro a la semana, según la OMS",
              head: ["Volumen", "Tiempo a la semana"],
              rows: [
                ["80 dB", "40 horas"],
                ["85 dB", "12 horas y media"],
                ["90 dB", "4 horas"],
                ["95 dB", "1 hora y cuarto"],
                ["100 dB", "20 minutos"],
                ["110 dB", "2 minutos y medio"],
              ],
            },
          },
          { p: "El tiempo se suma. Dos horas diarias a 85 dB son 14 a la semana, por encima del límite." },
        ],
      },
      {
        title: "Cómo saber a cuántos decibelios escuchas",
        blocks: [
          {
            steps: [
              "Busca en los ajustes de sonido o de salud del móvil. Muchos registran el nivel de los auriculares.",
              "Si el tuyo no lo hace, quédate por debajo del 60 % de la barra de volumen.",
              "Si tu móvil permite poner un límite de volumen, actívalo. Es lo más útil en el de un niño.",
            ],
          },
        ],
      },
      {
        title: "Para qué sirve la cancelación de ruido",
        blocks: [
          { p: "En el metro o en un avión subimos el volumen para tapar el ruido de fondo. Si los auriculares lo reducen, se oye bien con menos. Por eso la OMS aconseja usar unos que se ajusten bien y que cancelen el ruido." },
          { p: "El ajuste cuenta tanto como la electrónica: prueba las almohadillas de distintos tamaños que vienen en la caja hasta que no se muevan." },
          { note: "En la calle, quita la cancelación o usa el modo de sonido ambiente. Necesitas oír el tráfico." },
        ],
      },
      {
        title: "Señales de que te estás pasando",
        blocks: [
          {
            list: [
              "Un pitido o zumbido en los oídos que no se va.",
              "Te cuesta oír los sonidos agudos.",
              "Te cuesta entender lo que te dicen, sobre todo por teléfono o con ruido alrededor.",
            ],
          },
          { p: "Si te ocurre, pide que te revisen el oído. La OMS recomienda hacerlo una vez al año a quien usa mucho los auriculares." },
        ],
      },
    ],
    products: [{ slug: "soundcore-p31i-anker", why: "Tienen cancelación de ruido, así que en el transporte no hace falta subir tanto el volumen." }],
    sources: [{ publisher: "Organización Mundial de la Salud", title: "Deafness and hearing loss: Safe listening", url: "https://who.int/news-room/questions-and-answers/item/deafness-and-hearing-loss-safe-listening" }],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "pastillas-lavavajillas-o-gel",
    title: "Pastillas, cápsulas o gel para el lavavajillas: cuál elegir y qué errores evitar",
    metaTitle: "Lavavajillas: ¿pastillas, cápsulas o gel?",
    description: "Qué diferencia hay entre pastillas, cápsulas y gel, si el «todo en uno» evita echar sal y qué hacer para que la vajilla salga limpia a la primera.",
    group: "hogar",
    answer:
      "Las pastillas «todo en uno» son la opción equilibrada: lavan bien y cuestan menos que las cápsulas. El gel es más barato y permite ajustar la dosis, pero lava peor. Si tu agua tiene mucha cal, sigue haciendo falta sal aunque la pastilla diga que la incluye.",
    sections: [
      {
        title: "En qué se diferencian",
        blocks: [
          {
            table: {
              caption: "Comparación de formatos con los datos de la OCU de septiembre de 2023",
              head: ["", "Pastillas", "Cápsulas", "Gel"],
              rows: [
                ["Precio medio por dosis", "21 céntimos", "31 céntimos", "17 céntimos"],
                ["Cómo lava", "Bien", "Bien", "Aceptable"],
                ["Ajustar la dosis", "No", "No", "Sí"],
                ["Inconveniente", "Sobra producto con media carga", "La humedad las pega", "Hay que medirlo bien"],
              ],
            },
          },
          { p: "Son precios medios de aquel estudio y habrán cambiado. Lo que sirve es la proporción: las cápsulas salían casi un 50 % más caras que las pastillas." },
          { p: "Para comparar dos envases, divide el precio entre el número de lavados, o usa la [calculadora de envases](/herramientas/precio-por-unidad). En un gel, desconfía del «hasta»: suele estar calculado para vajilla poco sucia." },
        ],
      },
      {
        title: "¿Hay que echar sal si uso «todo en uno»?",
        blocks: [
          { p: "Depende del agua de tu zona. Si es muy calcárea, la OCU aconseja tener lleno el depósito de sal y ajustar el descalcificador de la máquina, aunque las pastillas la incluyan. Si los vasos salen blanquecinos, empieza por ahí." },
        ],
      },
      {
        title: "Cómo sacarle partido",
        blocks: [
          {
            list: [
              "Quita los restos de comida, pero no enjuagues los platos bajo el grifo: no hace falta.",
              "Espera a llenarlo: con media carga gastas la misma pastilla.",
              "Pon lo más sucio abajo, y los vasos y cazuelas boca abajo.",
              "Limpia el filtro una vez a la semana.",
              "Guarda las cápsulas en un sitio seco, con las manos secas al cogerlas y fuera del alcance de los niños.",
            ],
          },
        ],
      },
    ],
    products: [{ slug: "finish-ultimate-infinity-shine-100", why: "Formato grande. Divide el precio entre 100 lavados para compararlo con otros." }],
    sources: [
      { publisher: "OCU", title: "¿Son mejores las pastillas lavavajillas?", url: "https://www.ocu.org/electrodomesticos/detergentes-lavavajillas/informe/detergentes-para-lavavajillas-pastillas-todo-en-uno" },
      { publisher: "OCU", title: "Lavavajillas: consejos de uso", url: "https://www.ocu.org/electrodomesticos/lavavajillas/noticias/lavavajillas-consejos-de-uso537634" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "toallitas-inodoro",
    title: "¿Se pueden tirar las toallitas al inodoro?",
    metaTitle: "¿Se pueden tirar toallitas al váter? Qué dice la norma",
    description: "Por qué las toallitas atascan las tuberías aunque ponga «biodegradable», qué significan los símbolos del envase y qué prepara la ley en España.",
    group: "hogar",
    answer:
      "No. Las toallitas van a la basura, al contenedor de restos, también las de bebé y las que dicen ser biodegradables. No se deshacen como el papel higiénico y atascan tuberías y depuradoras.",
    sections: [
      {
        title: "Por qué no se deshacen",
        blocks: [
          { p: "Las toallitas llevan fibras que les dan resistencia para no romperse al usarlas. Esa misma resistencia hace que aguanten enteras en la tubería. En un estudio que cita Eroski Consumer, tras dos días en agua se había deshecho el 36 % de las toallitas, frente al 95 % del papel higiénico." },
          { p: "«Biodegradable» solo quiere decir que acabará descomponiéndose, no que lo haga antes de llegar a la depuradora." },
        ],
      },
      {
        title: "Los símbolos del envase",
        blocks: [
          { p: "La norma UNE 149002 fijó las pruebas que tiene que pasar un producto para anunciarse como apto para el inodoro. En el envase se ve así:" },
          {
            list: [
              "Círculo rojo tachado: a la papelera. Es el que lleva la mayoría.",
              "Círculo verde: ha superado las pruebas. Suele verse en el papel higiénico húmedo.",
            ],
          },
          { p: "Aun con el círculo verde, la OCU pide echarlos a la basura y que se deje de llamar «papel higiénico» a estos productos." },
        ],
      },
      {
        title: "Qué dice la ley",
        blocks: [
          { p: "El Ministerio para la Transición Ecológica sacó a consulta en 2025 un real decreto que prohíbe tirar cualquier toallita por el inodoro, también las que cumplen la norma, y obliga a los fabricantes a pagar parte de la limpieza. En mayo de 2026 seguía pendiente de aprobarse." },
        ],
      },
      {
        title: "Consejos para casa",
        blocks: [
          {
            list: [
              "Pon una papelera con tapa junto al inodoro. Es lo que más ayuda.",
              "En casa, el agua y el jabón limpian igual. Deja las toallitas para cuando estés fuera.",
              "Si compras un pack grande, mira la fecha: una vez abierto el paquete, se secan.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "dodot-pure-aqua-toallitas-1152", why: "Toallitas de bebé en formato grande. Van a la basura, no al inodoro." },
      { slug: "nicky-ultrasoft-papel-higienico", why: "Papel higiénico seco, el que sí se deshace en el agua." },
      { slug: "foxy-seda-papel-higienico-30", why: "Papel higiénico seco, en paquete de 30 rollos." },
    ],
    sources: [
      { publisher: "Eroski Consumer", title: "Así sabrás qué toallitas puedes echar al váter y cuáles no", url: "https://www.consumer.es/medio-ambiente/dilema-resuelto-asi-sabras-por-fin-que-toallitas-puedes-echar-al-vater-y-cuales-no.html" },
      { publisher: "OCU", title: "Nota de prensa sobre los atascos por toallitas (marzo de 2025)", url: "https://www.ocu.org/organizacion/prensa/notas-de-prensa/2025/toallitasclm240325" },
      { publisher: "Ministerio para la Transición Ecológica", title: "Borrador del real decreto sobre toallitas y globos", url: "https://www.miteco.gob.es/content/dam/miteco/es/calidad-y-evaluacion-ambiental/participacion-publica/anexos/sgresiduos/toallitas-y-globos/250527%20Borrador%20Texto%20RD%20Toallitas%20y%20Globos.pdf" },
      { publisher: "Xataka Home", title: "Estado del real decreto (mayo de 2026)", url: "https://www.xatakahome.com/a-fondo/gobierno-esta-a-punto-prohibir-tirar-toallitas-inodoro-real-decreto-hacerlo-puede-salir-muy-caro" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "cuidar-cuchillos-cocina",
    title: "Cómo lavar, guardar y afilar los cuchillos de cocina",
    metaTitle: "Cuidar los cuchillos: lavavajillas, chaira y filo",
    description: "Por qué no conviene meter los cuchillos en el lavavajillas, a qué ángulo se pasa la chaira y cómo guardarlos para que corten más tiempo.",
    group: "cocina",
    answer:
      "Lávalos a mano nada más usarlos y sécalos enseguida. Arcos desaconseja el lavavajillas y Zwilling avisa de que puede acortar su vida. Pasa la chaira a menudo, con la hoja a unos 20 grados, y no los guardes sueltos en el cajón.",
    sections: [
      {
        title: "Lavarlos",
        blocks: [
          {
            steps: [
              "A mano, con agua templada, jabón suave y una esponja que no raye.",
              "Justo después de usarlos. No los dejes en remojo.",
              "Sécalos en el momento con un paño. La humedad es lo que acaba manchando el acero.",
            ],
          },
          { p: "Evita la lejía y los productos con cloro: atacan el acero, aunque sea inoxidable." },
        ],
      },
      {
        title: "¿Y si los meto en el lavavajillas?",
        blocks: [
          { p: "No es lo recomendable: el calor, los detergentes fuertes y los golpes con otros cubiertos estropean el filo. Si aun así lo haces:" },
          {
            list: [
              "Colócalos con la hoja hacia abajo, separados de lo demás.",
              "Nunca los de mango de madera.",
              "Sácalos y sécalos a mano al terminar. El secado de la máquina no suele bastar.",
            ],
          },
        ],
      },
      {
        title: "Mantener el filo",
        blocks: [
          { p: "La chaira es la barra de acero que se usa para repasar el filo entre un afilado y otro. Arcos aconseja usarla de forma periódica:" },
          {
            steps: [
              "Sujeta la chaira firme, con los dedos protegidos detrás de la guarda.",
              "Apoya la hoja formando un ángulo de unos 20 grados.",
              "Deslízala a lo largo de la chaira, de la base a la punta.",
              "Repite cambiando de lado cada vez.",
            ],
          },
          { p: "Si después de pasarla sigue sin cortar, toca afilar de verdad, con un afilador o una piedra." },
        ],
      },
      {
        title: "Guardarlos",
        blocks: [{ p: "En un taco, en una bandeja con separadores o con una funda. Sueltos en el cajón se golpean, pierden filo y es fácil cortarse al buscarlos. Y corta siempre sobre una tabla, no sobre un plato o la encimera." }],
      },
    ],
    products: [
      { slug: "arcos-cuchillos-mondadores-6", why: "Cuchillos pequeños para pelar y cortar fruta y verdura." },
      { slug: "arcos-cuchillos-chuleteros", why: "Cuchillos de mesa para carne." },
    ],
    sources: [
      { publisher: "Arcos", title: "Consejos de uso", url: "https://www.arcos.com/en_OC/use-tips" },
      { publisher: "Zwilling", title: "Cómo limpiar y cuidar los cuchillos", url: "https://www.zwilling.com/es/magazine/uso-y-cuidado/article-use-care-knives.html" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "cepillo-electrico-o-manual",
    title: "Cepillo de dientes eléctrico o manual: cuándo compensa y en qué fijarse",
    metaTitle: "¿Cepillo eléctrico o manual? Cuándo compensa",
    description: "Si el cepillo eléctrico limpia mejor que el manual, qué funciones merecen la pena, cada cuánto cambiar el cabezal y qué extras te puedes ahorrar.",
    group: "cuidado-personal",
    answer:
      "Los eléctricos quitan algo más de placa, según los estudios, pero un cepillado manual bien hecho puede ser igual de eficaz. Si compras uno, busca temporizador, sensor de presión y recambios fáciles de encontrar. La app y la pantalla son prescindibles.",
    sections: [
      {
        title: "Cuánto se nota la diferencia",
        blocks: [
          { p: "Cochrane, una organización que revisa estudios médicos, comparó los dos tipos en 2014. A partir de los tres meses, con el eléctrico había un 21 % menos de placa y un 11 % menos de inflamación de las encías." },
          { p: "La misma revisión avisa de que no está claro cuánto importa esa diferencia para la salud de la boca. Si te cepillas bien a mano y tu dentista no te dice lo contrario, no tienes por qué cambiar." },
        ],
      },
      {
        title: "Qué funciones merecen la pena",
        blocks: [
          {
            table: {
              caption: "Funciones de un cepillo eléctrico, según el análisis de la OCU",
              head: ["Función", "Para qué sirve", "¿Importa?"],
              rows: [
                ["Temporizador", "Llegar a los dos minutos y repartirlos por toda la boca", "Sí"],
                ["Sensor de presión", "Avisa si aprietas demasiado, y así protege las encías", "Sí"],
                ["Batería de litio", "Dos o tres semanas por carga, frente a cinco o seis días en los básicos", "Si viajas"],
                ["Aplicación y pantalla", "Ver qué zonas te dejas", "Es un extra"],
              ],
            },
          },
          { p: "La OCU sitúa la mejor relación entre calidad y precio en la gama media, y aconseja gastar antes en buenos recambios que en extras digitales." },
        ],
      },
      {
        title: "El gasto que no se ve: los cabezales",
        blocks: [
          { p: "Hay que cambiar el cabezal cada tres meses, igual que un cepillo manual. Son cuatro al año por persona. Antes de elegir un modelo, mira cuánto cuestan los suyos: en unos años pueden sumar más que el cepillo." },
          { p: "Comprueba también cuáles le sirven. Algunos fabricantes usan cabezales exclusivos; otros admiten genéricos, que suelen ser más baratos." },
        ],
      },
      {
        title: "Cómo usarlo",
        blocks: [
          {
            list: [
              "Dos veces al día, al menos dos minutos cada vez.",
              "Sin frotar: apoya el cabezal en cada diente y deja que se mueva solo.",
              "Sin apretar. Si tiene sensor, hazle caso.",
              "Limpia también entre los dientes. El cepillo no llega ahí, y un [irrigador](/guias/irrigador-dental) tampoco lo resuelve solo.",
            ],
          },
          { p: "Si tienes las encías sensibles, ortodoncia o implantes, pregunta a tu dentista qué cabezal te conviene." },
        ],
      },
    ],
    products: [{ slug: "oral-b-io-9", why: "Gama alta: tiene temporizador y sensor de presión, y añade pantalla y seguimiento." }],
    sources: [
      { publisher: "Cochrane", title: "Cepillos eléctricos y manuales para la salud de la boca (2014, en inglés)", url: "https://pubmed.ncbi.nlm.nih.gov/24934383/" },
      { publisher: "OCU", title: "Cepillos de dientes eléctricos", url: "https://www.ocu.org/salud/higiene-diaria/informe/cepillos-dientes-electricos" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "irrigador-dental",
    title: "Irrigador dental: para qué sirve y por qué no sustituye al hilo",
    metaTitle: "Irrigador dental: ¿sirve?, ¿sustituye al hilo?",
    description: "Qué dicen los estudios sobre los irrigadores dentales, a quién le convienen, en qué se diferencian los portátiles y quién debe preguntar antes.",
    group: "cuidado-personal",
    answer:
      "Es un complemento, no un sustituto: no reemplaza al cepillado, al hilo ni a los cepillos interdentales. Resulta más útil si llevas ortodoncia o implantes. Las pruebas de que mejore las encías por sí solo son débiles.",
    sections: [
      {
        title: "Qué dicen los estudios",
        blocks: [
          { p: "Cochrane, una organización que revisa estudios médicos, comparó cepillarse solo con cepillarse y además limpiar entre los dientes:" },
          {
            list: [
              "Irrigador: puede reducir la inflamación de las encías al mes, pero no se vio a los tres ni a los seis. Tampoco redujo la placa.",
              "Hilo dental: puede reducir la inflamación al mes, a los tres y a los seis meses.",
              "Cepillos interdentales: pueden reducir la inflamación más que el hilo, al mes y a los tres meses.",
            ],
          },
          { p: "La propia revisión avisa de que la certeza de estos resultados es baja o muy baja. La OCU, por su parte, lo ve útil como apoyo, sobre todo con ortodoncia, implantes o enfermedad de las encías." },
        ],
      },
      {
        title: "Portátil o de sobremesa",
        blocks: [
          {
            table: {
              caption: "Diferencias entre los dos tipos, según la OCU",
              head: ["", "Portátil", "De sobremesa"],
              rows: [
                ["Potencia y niveles", "Menos", "Más"],
                ["Depósito", "Pequeño: puede que haya que rellenarlo", "Para varios minutos"],
                ["Alimentación", "Batería", "Enchufe"],
                ["Espacio", "Cabe en un neceser", "Ocupa sitio en el baño"],
              ],
            },
          },
        ],
      },
      {
        title: "Cómo empezar",
        blocks: [
          {
            steps: [
              "Llena el depósito con agua templada.",
              "Empieza con la presión más baja y súbela poco a poco otros días.",
              "Pon la punta en la línea de la encía, a unos 90 grados, y recorre la boca despacio empezando por las muelas.",
              "Vacía el depósito y sécalo al acabar.",
              "Cambia la boquilla cada tres a seis meses. Cada persona, la suya.",
            ],
          },
          { note: "No eches vinagre, zumo, aceites esenciales, alcohol ni agua oxigenada concentrada en el depósito." },
        ],
      },
      {
        title: "Cuándo preguntar antes al dentista",
        blocks: [
          {
            list: [
              "Si te han operado la boca hace poco, o tienes heridas, una infección o un sangrado importante: no lo uses.",
              "Si tienes problemas de corazón o tomas anticoagulantes.",
              "Si tienes las defensas bajas. Usa entonces agua embotellada, o hervida y enfriada.",
            ],
          },
        ],
      },
    ],
    products: [{ slug: "zealza-irrigador-dental-portatil", why: "Es de los portátiles: comprueba la capacidad del depósito y los niveles de presión." }],
    sources: [
      { publisher: "Cochrane", title: "Dispositivos para la limpieza entre los dientes, además del cepillado", url: "https://www.cochrane.org/es/CD012018/uso-domiciliario-de-dispositivos-para-la-limpieza-entre-los-dientes-ademas-del-cepillado-de-los" },
      { publisher: "OCU", title: "Irrigadores dentales", url: "https://www.ocu.org/salud/higiene-diaria/informe/irrigadores-dentales" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "etiqueta-complementos-alimenticios",
    title: "Qué tiene que decir la etiqueta de un complemento alimenticio y cuándo preguntar antes de tomarlo",
    metaTitle: "Complementos alimenticios: cómo leer la etiqueta",
    description: "Qué datos y advertencias debe llevar un complemento alimenticio, qué promesas están prohibidas y cuándo hablar antes con tu médico o farmacéutico.",
    group: "alimentacion",
    answer:
      "Tiene que poner «complemento alimenticio», la dosis diaria, cuánto lleva de cada nutriente en esa dosis y tres advertencias. Si promete curar o prevenir una enfermedad, incumple la ley. Y si tomas medicación, estás embarazada o es para un niño, pregunta antes a tu médico o farmacéutico.",
    sections: [
      {
        title: "Qué es y qué no es",
        blocks: [
          { p: "Es un alimento concentrado que se toma en dosis: vitaminas, minerales, plantas, aminoácidos y otras sustancias, en cápsulas, polvo, gotas o gominolas. Sirve para completar la dieta, no para sustituirla." },
          { p: "No es un medicamento. Se puede vender sin autorización previa: la empresa lo comunica a las autoridades y responde de que sea seguro." },
        ],
      },
      {
        title: "Lo que tiene que decir la etiqueta",
        blocks: [
          {
            table: {
              caption: "Datos obligatorios que más ayudan a elegir",
              head: ["Dato", "Para qué te sirve"],
              rows: [
                ["Las palabras «complemento alimenticio»", "Sabes que es un alimento y no un medicamento"],
                ["Dosis diaria recomendada", "Es el máximo que no hay que superar"],
                ["Cantidad de cada nutriente por dosis diaria", "Permite comparar dos productos. En vitaminas y minerales va también el porcentaje del valor de referencia"],
                ["Ingredientes, con los alérgenos", "Mira también de qué está hecha la cápsula"],
                ["Fecha, conservación y empresa responsable", "Sabes hasta cuándo dura y a quién reclamar"],
              ],
            },
          },
          { p: "Además, tiene que llevar estas tres advertencias:" },
          {
            list: [
              "No superar la dosis diaria recomendada.",
              "No usarlo como sustituto de una dieta equilibrada.",
              "Mantenerlo fuera del alcance de los niños más pequeños.",
            ],
          },
        ],
      },
      {
        title: "Promesas de las que desconfiar",
        blocks: [
          {
            list: [
              "Que cura, trata o previene una enfermedad: está prohibido decirlo.",
              "Que con una dieta variada no basta: tampoco se puede afirmar en general.",
              "Que adelgaza, aumenta el músculo o mejora la vida sexual sin esfuerzo.",
              "Que «no tiene efectos secundarios» porque es natural. Que algo sea natural no lo hace seguro.",
            ],
          },
          { p: "En la web de la AESAN, la agencia española de seguridad alimentaria, puedes mirar si un complemento está notificado, si sus declaraciones de salud están autorizadas y si ha tenido alguna alerta." },
        ],
      },
      {
        title: "Cuándo preguntar antes",
        blocks: [
          {
            list: [
              "Si tomas algún medicamento: algunos complementos interactúan con ellos.",
              "Si tienes una enfermedad o te van a operar.",
              "Si estás embarazada. El exceso de vitamina A, por ejemplo, puede ser perjudicial.",
              "Si es para un niño.",
              "Si ya tomas otro: es fácil sumar dos veces la misma vitamina.",
            ],
          },
          { note: "No dejes ni cambies un medicamento recetado por un complemento. Si algo te sienta mal, deja de tomarlo y díselo a tu médico o farmacéutico." },
        ],
      },
      {
        title: "Al comprarlo por internet",
        blocks: [
          {
            steps: [
              "Comprueba que la etiqueta está en español y que se ven los ingredientes y la dosis.",
              "Mira quién lo vende: en una plataforma, el responsable es el vendedor.",
              "Al recibirlo, revisa la fecha y que el envase llega cerrado.",
              "Compara el precio por dosis diaria, no por bote: uno puede traer más cápsulas y necesitar más al día.",
            ],
          },
        ],
      },
    ],
    products: [],
    sources: [
      { publisher: "AESAN", title: "¿Qué necesito saber sobre los complementos alimenticios?", url: "https://aesan.gob.es/dam/jcr:2178a5cd-77f9-4c54-abdb-6865aebf74c1/saber_complementos.pdf" },
      { publisher: "Comunidad de Madrid", title: "Complementos alimenticios: siempre bajo control", url: "https://www.comunidad.madrid/servicios/salud/complementos-alimenticios-siempre-control" },
      { publisher: "AESAN", title: "Compra segura de alimentos por internet", url: "https://www.aesan.gob.es/dam/AESAN/documentos/publicaciones/seguridad_alimentaria/COMPRA_SEGURA_DE_ALIMENTOS_POR_INTERNET.pdf" },
    ],
    publishedAt: "2026-12-27",
    reviewedAt: "2026-12-27",
  },
  {
    slug: "etiqueta-ropa-calzado-devolver",
    title: "Ropa y calzado por internet: qué dice la etiqueta y cómo devolver lo que no te queda bien",
    metaTitle: "Ropa y calzado online: etiqueta, talla y devolución",
    description: "Cómo leer la composición de la ropa y los materiales del calzado, acertar con la talla y saber quién paga si devuelves una compra por internet.",
    group: "moda",
    answer:
      "La etiqueta de la ropa dice qué porcentaje lleva de cada fibra, de más a menos. La del calzado, de qué son el empeine, el forro con la plantilla y la suela. Si compras por internet tienes 14 días desde que lo recibes para devolverlo sin dar motivos, aunque el envío de vuelta puede correr de tu cuenta.",
    sections: [
      {
        title: "La etiqueta de la ropa",
        blocks: [
          { p: "En la Unión Europea tiene que ir bien sujeta a la prenda, por ejemplo cosida, y en el idioma del país donde se vende." },
          {
            list: [
              "Las fibras van con su porcentaje, de mayor a menor: la primera es la que más pesa.",
              "«100 %», «puro» o «todo» solo se pueden poner si no lleva ninguna otra fibra.",
              "Si tiene partes de origen animal que no son tejido, como piel o plumas, tiene que decirlo.",
            ],
          },
          { p: "Fíjate en que el título del anuncio y la composición digan lo mismo: «tacto lana» no es lana." },
        ],
      },
      {
        title: "La etiqueta del calzado",
        blocks: [
          { p: "Va al menos en uno de los dos zapatos, con dibujos o con palabras, y describe tres partes." },
          {
            table: {
              caption: "Partes del calzado que describe la etiqueta",
              head: ["Parte", "Qué es"],
              rows: [
                ["Empeine", "Lo que cubre el pie por fuera"],
                ["Forro y plantilla", "Lo que toca el pie por dentro"],
                ["Suela", "Lo que toca el suelo"],
              ],
            },
          },
          { p: "De cada una dice si es cuero, cuero untado, textil u otro material. Si ninguno llega al 80 %, tiene que nombrar los dos principales. Por eso un zapato puede ser de cuero por fuera y no por dentro." },
        ],
      },
      {
        title: "Antes de elegir talla",
        blocks: [
          {
            steps: [
              "Mide una prenda tuya que te quede bien, extendida y sin estirar. En calzado, mide el pie de talón a dedo.",
              "Compáralo con la tabla de medidas de esa marca, en centímetros. El mismo número cambia de una a otra.",
              "Mira si la talla que ves es española, europea, británica o americana.",
              "Lee quién lo vende y qué dice de las devoluciones.",
            ],
          },
        ],
      },
      {
        title: "Si no te queda bien",
        blocks: [
          {
            list: [
              "Tienes 14 días desde que lo recibes para decir que lo devuelves, sin explicar por qué. Hazlo por escrito.",
              "Te tienen que devolver lo pagado, con el envío normal de ida, como mucho 14 días después de saberlo.",
              "El envío de vuelta lo pagas tú, salvo que el vendedor lo asuma o no te avisara antes de comprar.",
              "Puedes comprobar cómo es. Si lo usas más de lo necesario para eso, pueden descontarte lo que haya perdido de valor.",
            ],
          },
          { note: "No se pueden devolver así las prendas hechas a medida o personalizadas, ni las que vienen precintadas por higiene si has roto el precinto. Tampoco lo que compras a un particular." },
        ],
      },
    ],
    products: [],
    sources: [
      { publisher: "Unión Europea", title: "Etiquetado de los textiles", url: "https://europa.eu/youreurope/business/product-requirements/labels-markings/textile-label/index_es.htm" },
      { publisher: "Unión Europea", title: "Etiquetado del calzado", url: "https://europa.eu/youreurope/business/product-requirements/labels-markings/footwear-label/index_es.htm" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Devoluciones de compras en línea", url: "https://portal-cec.consumo.gob.es/es/informacion-general/compras-online/devoluciones" },
      { publisher: "Unión Europea", title: "Devolución de productos", url: "https://europa.eu/youreurope/citizens/consumers/shopping/returning-unwanted-goods/index_es.htm" },
    ],
    publishedAt: "2026-12-28",
    reviewedAt: "2026-12-28",
  },
];

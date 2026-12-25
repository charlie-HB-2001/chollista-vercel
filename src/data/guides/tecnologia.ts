import type { Guide } from "./types";

export const technologyGuides: Guide[] = [
  {
    slug: "bateria-externa-avion",
    title: "Batería externa en el avión: cuántas puedes llevar y de qué capacidad",
    metaTitle: "Batería externa en el avión: normas para 2027",
    description: "Dos baterías externas por persona, de 100 Wh como máximo y siempre en cabina. Cómo pasar de mAh a Wh y qué no se puede hacer a bordo.",
    group: "tecnologia",
    answer:
      "Puedes llevar dos baterías externas por persona, de hasta 100 Wh cada una, siempre en el equipaje de mano. No se pueden recargar durante el vuelo y algunas aerolíneas, como Iberia, tampoco dejan usarlas. Una de 20.000 mAh suele rondar los 74 Wh, así que entra en el límite.",
    sections: [
      {
        title: "Qué ha cambiado",
        blocks: [
          { p: "La Organización de Aviación Civil Internacional (OACI) limitó las baterías externas a dos por pasajero y prohibió recargarlas a bordo desde el 27 de marzo de 2026." },
          { p: "La edición de 2027 de la reglamentación de IATA, la asociación de aerolíneas, se aplica desde el 1 de enero de 2027. Recoge ese máximo de dos y no permite a los pasajeros llevar baterías externas de más de 100 Wh. La compañía no puede autorizar una tercera." },
          { note: "Cada aerolínea puede ser más estricta. Mira sus condiciones antes de volar, también las del vuelo de vuelta si es con otra compañía." },
        ],
      },
      {
        title: "De mAh a Wh: cómo saber si la tuya vale",
        blocks: [
          { p: "El límite se mide en vatios hora (Wh). Si la etiqueta trae los Wh, usa ese número. Si solo trae mAh y voltios, divide los mAh entre 1.000 y multiplica por los voltios." },
          {
            table: {
              caption: "Capacidad aproximada con celdas de 3,7 V, la tensión habitual de las baterías de litio",
              head: ["Capacidad", "Wh aproximados", "¿Dentro de los 100 Wh?"],
              rows: [
                ["5.000 mAh", "18,5 Wh", "Sí"],
                ["10.000 mAh", "37 Wh", "Sí"],
                ["20.000 mAh", "74 Wh", "Sí"],
                ["26.800 mAh", "99 Wh", "Sí, muy justo"],
                ["30.000 mAh", "111 Wh", "No"],
              ],
            },
          },
          { p: "Es mejor una batería que lleve los Wh impresos. En el control solo pueden fiarse de lo que pone la etiqueta, y con 5 V en lugar de 3,7 V la misma cuenta da un resultado bastante mayor." },
        ],
      },
      {
        title: "Dónde llevarla y qué no hacer",
        blocks: [
          {
            list: [
              "Llévala contigo en cabina, nunca en la maleta facturada. Si te hacen facturar la de mano en la puerta, sácala antes.",
              "No la dejes en el compartimento superior. IATA lo desaconseja e Iberia lo prohíbe: va en el bolsillo, en el asiento delantero o debajo de él.",
              "Protege los contactos para que no haga cortocircuito: en su caja, en una funda o con cinta sobre los terminales.",
              "No la enchufes a la toma del avión para recargarla.",
              "No la uses para cargar el móvil en el rodaje, el despegue ni el aterrizaje. Con Iberia, en ningún momento del vuelo.",
            ],
          },
        ],
      },
      {
        title: "Qué mirar si vas a comprar una para viajar",
        blocks: [
          {
            list: [
              "Que los Wh estén impresos en la propia batería, no solo en la caja.",
              "Entre 10.000 y 20.000 mAh cubres varias cargas de móvil sin acercarte al límite.",
              "Si quieres cargar también un portátil, fíjate en los vatios de salida y no solo en la capacidad. Lo explicamos en [cuántos vatios necesita tu cargador](/guias/cuantos-vatios-cargador-usb-c).",
              "Los cables integrados ahorran espacio, pero si se estropean no se pueden cambiar.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "anker-zolo-20000", why: "20.000 mAh y cables integrados. Comprueba los Wh impresos en la batería antes de volar." },
      { slug: "anker-nano-ii-65w", why: "Un cargador de pared no es una batería: no cuenta para el límite de dos." },
    ],
    sources: [
      { publisher: "OACI", title: "New power bank restrictions will safeguard international aviation", url: "https://www.icao.int/news/new-power-bank-restrictions-will-safeguard-international-aviation" },
      { publisher: "IATA", title: "Cambios de la edición 68 de la reglamentación de mercancías peligrosas (1 de enero de 2027)", url: "https://www.iata.org/contentassets/852fbcbda9c540b893adee66e9ad81ad/dgr-68-en-significant-changes.pdf" },
      { publisher: "IATA", title: "Passengers travelling with lithium batteries", url: "https://www.iata.org/contentassets/6fea26dd84d24b26a7a1fd5788561d6e/passengers_travelling_with_lithium_batteries.pdf" },
      { publisher: "Iberia", title: "Dispositivos electrónicos en el equipaje", url: "https://www.iberia.com/es/equipajes/dispositivos-electronicos/" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "cuantos-vatios-cargador-usb-c",
    title: "Cuántos vatios necesita tu cargador USB-C",
    metaTitle: "Cuántos vatios necesita un cargador USB-C",
    description: "Cómo saber la potencia que admite tu móvil o tu portátil, qué pasa si el cargador tiene más vatios y cómo se reparten entre varios puertos.",
    group: "tecnologia",
    answer:
      "Busca en el aparato o en su caja la potencia máxima de carga y elige un cargador que llegue a ella por un solo puerto. Si se queda corto, cargará más despacio. Si tiene más vatios, no pasa nada: el aparato solo toma los que admite.",
    sections: [
      {
        title: "Cómo saber cuántos vatios admite tu aparato",
        blocks: [
          {
            steps: [
              "Mira la etiqueta de la caja. En los aparatos vendidos en la Unión Europea hay un dibujo de un cargador con dos números: la potencia mínima que necesita y la máxima que aprovecha.",
              "Si junto a los números pone «USB PD», admite carga rápida con el estándar USB Power Delivery.",
              "Si no tienes la caja, mira el cargador original. Multiplica los voltios por los amperios de salida: 20 V por 3,25 A son 65 W.",
            ],
          },
          { p: "El conector USB-C no garantiza la potencia. Un cargador de móvil entra en el puerto de un portátil, pero puede no tener fuerza para cargarlo mientras lo usas." },
        ],
      },
      {
        title: "¿Es malo un cargador con más vatios?",
        blocks: [
          { p: "No. Con USB Power Delivery, el cargador y el aparato acuerdan la potencia y se ajusta a lo que el aparato necesita. El estándar llega hasta 240 W, y aun así un móvil recibe solo lo que admite." },
          { p: "El cable también cuenta: tiene que soportar la potencia que quieres usar. Si el cargador y el aparato son rápidos y la carga va lenta, prueba con otro cable." },
        ],
      },
      {
        title: "La trampa de los cargadores con varios puertos",
        blocks: [
          { p: "Los vatios que se anuncian son los de un solo puerto en uso. Al conectar más aparatos, se reparten. Este es el reparto que publica Anker para su cargador 735 (Nano II 65W), de tres puertos:" },
          {
            table: {
              caption: "Reparto de potencia del Anker 735, según el fabricante",
              head: ["Qué conectas", "USB-C 1", "USB-C 2", "USB-A"],
              rows: [
                ["Un solo aparato", "65 W", "65 W", "22,5 W"],
                ["Los dos USB-C", "45 W", "20 W", "—"],
                ["USB-C 1 y USB-A", "40 W", "—", "22,5 W"],
                ["USB-C 2 y USB-A", "—", "12 W", "12 W"],
                ["Los tres", "40 W", "12 W", "12 W"],
              ],
            },
          },
          { p: "Si vas a cargar portátil y móvil a la vez, mira esa tabla en la ficha del cargador, no solo el número grande de la caja. Si lo que quieres es cargar lejos de un enchufe, mira [qué batería externa puedes llevar en el avión](/guias/bateria-externa-avion)." },
        ],
      },
      {
        title: "Qué dice la norma europea",
        blocks: [
          { p: "Móviles, tabletas, auriculares, cámaras, consolas portátiles y otros aparatos pequeños se venden en la Unión Europea con USB-C desde el 28 de diciembre de 2024. Los portátiles, desde el 28 de abril de 2026." },
          { p: "También puedes comprar el aparato sin cargador. Si ya tienes uno con potencia suficiente, no necesitas otro." },
        ],
      },
    ],
    products: [
      { slug: "anker-nano-ii-65w", why: "65 W por un solo puerto. Si vas a usar varios a la vez, comprueba el reparto del modelo exacto." },
      { slug: "anker-zolo-20000", why: "Para cargar lejos de un enchufe. En una batería, los vatios de salida importan tanto como la capacidad." },
    ],
    sources: [
      { publisher: "Comisión Europea", title: "One common charging solution for all", url: "https://single-market-economy.ec.europa.eu/sectors/electrical-and-electronic-engineering-industries-eei/radio-equipment-directive-red/one-common-charging-solution-all_en" },
      { publisher: "Centro Europeo del Consumidor en España", title: "Cargadores comunes en la Unión Europea", url: "https://portal-cec.consumo.gob.es/sites/default/files/documentos/NI_Cargadores_Comunes_UE_08_01_2025.pdf" },
      { publisher: "Anker", title: "Anker 735 Charger (Nano II 65W)", url: "https://anker.com/eu-en/products/a2667" },
      { publisher: "Bandaancha", title: "La etiqueta del cargador universal", url: "https://bandaancha.eu/articulos/esta-etiqueta-cargador-universal-vendra-10529" },
      { publisher: "Xataka Móvil", title: "Carga obligatoria por USB-C en portátiles", url: "https://www.xatakamovil.com/movil-y-sociedad/cargador-unico-para-tu-movil-tu-portatil-carga-obligatoria-usb-c-tambien-llega-a-portatiles-este-mes" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "camara-vigilancia-casa-normas",
    title: "Cámara de vigilancia en casa: qué puedes grabar y qué no",
    metaTitle: "Cámara de vigilancia en casa: qué se puede grabar",
    description: "Lo que dice la Agencia Española de Protección de Datos sobre cámaras dentro de casa, en la entrada o apuntando a la calle, y con personal del hogar.",
    group: "tecnologia",
    answer:
      "Dentro de tu casa puedes grabar sin trámites si la cámara solo capta el interior y es para uso personal. Cambia si enfoca a la calle, al rellano o al vecino, o si en casa trabaja alguien: entonces se aplica la normativa de protección de datos.",
    sections: [
      {
        title: "Según dónde apunte la cámara",
        blocks: [
          {
            table: {
              caption: "Resumen de las fichas de la Agencia Española de Protección de Datos (AEPD)",
              head: ["Qué capta", "Qué implica"],
              rows: [
                ["Solo el interior de tu vivienda, para uso familiar", "Se considera actividad doméstica: no se aplica la normativa de protección de datos"],
                ["La entrada o el acceso a tu casa", "Solo la franja mínima imprescindible. Cartel informativo y resto de obligaciones"],
                ["La calle, el terreno o la casa de al lado", "No se puede, salvo esa franja mínima de acceso"],
                ["Zonas comunes del edificio", "Hace falta el acuerdo previo de la junta de propietarios"],
              ],
            },
          },
          { p: "Que la cámara no grabe y solo enseñe la imagen en directo no te libra: también es un tratamiento de datos." },
        ],
      },
      {
        title: "Si en casa trabaja alguien",
        blocks: [
          { p: "Con personal del hogar o cuidadores, la excepción doméstica deja de valer. La AEPD publicó unas orientaciones para cámaras en hogares de personas mayores que marcan los límites:" },
          {
            list: [
              "Informa antes, de forma clara y mejor por escrito.",
              "Úsala solo para el cuidado o la seguridad, no para controlar el trabajo todo el tiempo.",
              "Nunca en baños ni aseos, ni en la habitación de quien vive en la casa como interno.",
              "Evita grabar el sonido: es mucho más intrusivo que la imagen.",
              "Limita quién puede ver las imágenes y cuánto se guardan.",
            ],
          },
        ],
      },
      {
        title: "Si la cámara capta el exterior",
        blocks: [
          {
            list: [
              "Pon un cartel visible con quién es el responsable y dónde ejercer los derechos. La AEPD ofrece un modelo.",
              "Borra las imágenes como máximo al cabo de un mes, salvo las que entregues a la policía o al juzgado.",
              "Si la cámara gira o tiene zoom, configura zonas de privacidad para que no capte lo que no debe.",
              "Anota el tratamiento en un registro interno. La herramienta gratuita Facilita RGPD de la AEPD sirve para esto.",
            ],
          },
        ],
      },
      {
        title: "Qué mirar al elegir una cámara de interior",
        blocks: [
          {
            list: [
              "Dónde se guarda la grabación: en una tarjeta de memoria dentro de la cámara o en la nube, a veces con suscripción de pago.",
              "Si permite tapar zonas de la imagen o apagar la lente cuando estás en casa.",
              "Qué wifi usa. Muchas solo funcionan con la banda de 2,4 GHz.",
              "Que puedas cambiar la contraseña. Hazlo el primer día y no repitas la de otro servicio.",
            ],
          },
          { note: "Esta guía resume criterios publicados por la AEPD. No es asesoramiento legal: ante una duda concreta, consúltales." },
        ],
      },
    ],
    products: [{ slug: "tapo-c200", why: "Es de interior. Según TP-Link, guarda en tarjeta microSD de hasta 512 GB, tiene zonas de privacidad y usa wifi de 2,4 GHz." }],
    sources: [
      { publisher: "AEPD", title: "Cámaras para vigilar mi vivienda", url: "https://www.aepd.es/documento/fichas-videovigilancia-2-camaras-vivienda.pdf" },
      { publisher: "AEPD", title: "Orientaciones sobre videocámaras en el hogar de personas mayores", url: "https://www.aepd.es/documento/orientaciones-videocamaras-hogar-personas-mayores.pdf" },
      { publisher: "AEPD", title: "Preguntas frecuentes sobre videovigilancia", url: "https://www.aepd.es/preguntas-frecuentes/8-videovigilancia" },
      { publisher: "TP-Link", title: "Ficha técnica de la Tapo C200", url: "https://static.tp-link.com/upload/product-overview/2026/202608/20260817/Tapo_C200_5.0_Datasheet_ES.pdf" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "soporte-movil-coche-multa",
    title: "Soporte de móvil para el coche: dónde ponerlo para que no te multen",
    metaTitle: "Soporte de móvil en el coche: dónde ponerlo sin multa",
    description: "El soporte es legal si no te quita visión. Qué se puede hacer con el móvil en marcha, cuántos puntos se pierden y qué tipo de soporte conviene.",
    group: "tecnologia",
    answer:
      "Llevar el móvil en un soporte es legal si no te tapa la carretera ni los espejos. No existe un soporte «homologado por la DGT». Lo que se sanciona es tocarlo mientras conduces: 200 euros y 3 puntos, o 6 puntos si lo sujetas con la mano.",
    sections: [
      {
        title: "Qué se sanciona",
        blocks: [
          {
            table: {
              caption: "Uso del móvil al volante, según la DGT y el RACE",
              head: ["Situación", "Multa", "Puntos"],
              rows: [
                ["Sujetar el móvil con la mano mientras conduces", "200 €", "6"],
                ["Tocar el móvil o el navegador, aunque estén en un soporte", "200 €", "3"],
                ["Seguir las indicaciones del GPS sin tocarlo", "Ninguna", "Ninguno"],
              ],
            },
          },
          { p: "Un semáforo en rojo o un atasco no cambian nada: sigues conduciendo. Para escribir una dirección, estaciona antes." },
          { p: "Aparte está la visión. Si un agente considera que el soporte te la quita, puede denunciarte por el artículo 19 del Reglamento General de Circulación: 100 euros, según el RACE." },
        ],
      },
      {
        title: "Dónde colocarlo",
        blocks: [
          {
            list: [
              "Por debajo de la línea de visión, en posición baja o lateral.",
              "Nunca en mitad del parabrisas ni colgado del retrovisor.",
              "Sin tapar los espejos, los mandos ni la zona donde salta un airbag.",
              "Donde lo veas con un vistazo, sin girar la cabeza.",
            ],
          },
        ],
      },
      {
        title: "Rejilla, ventosa o imán",
        blocks: [
          {
            table: {
              caption: "Diferencias entre los soportes más comunes",
              head: ["Tipo", "A favor", "En contra"],
              rows: [
                ["Rejilla de ventilación", "Queda bajo y a mano", "Tapa una salida de aire y no encaja en todas las rejillas"],
                ["Ventosa", "Se cambia de coche con facilidad", "En el parabrisas es fácil que moleste a la vista; mejor en el salpicadero"],
                ["Imán", "Pones y quitas el móvil con una mano", "Suele necesitar una placa o una funda compatible"],
              ],
            },
          },
          { p: "Antes de comprar, mira la forma de tus rejillas y mide el móvil con la funda puesta." },
        ],
      },
      {
        title: "Antes de arrancar",
        blocks: [{ steps: ["Pon la ruta en el navegador.", "Elige la música y silencia las notificaciones.", "Comprueba que el soporte no se mueve y que el cable no estorba.", "Si cambias de destino, usa la voz o para en un sitio seguro."] }],
      },
    ],
    products: [{ slug: "cellularline-soporte-movil-coche", why: "Se sujeta a la rejilla de ventilación, por debajo del parabrisas. Mira en su ficha si encaja con las tuyas." }],
    sources: [
      { publisher: "DGT", title: "Tipos de infracciones y sanciones", url: "https://www.dgt.es/nuestros-servicios/multas-y-sanciones/conoce-los-tipos-de-infracciones-y-sanciones" },
      { publisher: "RACE", title: "Multa por usar el GPS en el coche: la normativa", url: "https://www.race.es/multa-por-usar-gps-coche-normativa" },
      { publisher: "RACE", title: "Qué dice la DGT sobre el soporte de móvil homologado", url: "https://www.race.es/normativa-dgt-soporte-movil" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "arrancador-bateria-coche",
    title: "Arrancador de batería para el coche: cuál elegir y cómo usarlo",
    metaTitle: "Arrancador de batería de coche: cuál elegir y cómo usarlo",
    description: "Qué amperios necesita un gasolina o un diésel, 12 o 24 voltios, los pasos para arrancar y por qué hay que recargarlo aunque no lo uses.",
    group: "tecnologia",
    answer:
      "Elige uno de 12 V con una intensidad de pico superior a la de arranque de tu batería. Un diésel puede necesitar hasta el doble que un gasolina. Recárgalo cada mes: si está vacío el día que lo necesitas, no sirve de nada.",
    sections: [
      {
        title: "Los tres datos que importan",
        blocks: [
          {
            table: {
              caption: "Qué mirar en la ficha del arrancador",
              head: ["Dato", "Para qué sirve", "Qué elegir"],
              rows: [
                ["Voltios (V)", "Tiene que coincidir con tu vehículo", "12 V en casi todos los coches; 24 V en autobuses, camiones y algunas caravanas"],
                ["Amperios de pico (A)", "La fuerza para mover el motor. Van de unos 200 a 2.000 A", "Más que la corriente de arranque de tu batería. Un diésel pide más"],
                ["Capacidad (mAh)", "Cuántas veces arranca sin recargar", "Uno pequeño da para una o dos veces"],
              ],
            },
          },
          { p: "La corriente de arranque de tu batería está en su etiqueta, en amperios, y también en el manual del coche." },
        ],
      },
      {
        title: "Cómo se usa",
        blocks: [
          {
            steps: [
              "Comprueba que el arrancador tiene al menos un 60 % de carga y que el contacto está quitado.",
              "Conecta la pinza positiva (+) al borne positivo de la batería.",
              "Conecta la pinza negativa (−) al borne negativo, o donde indique el manual del coche.",
              "Enciende el arrancador y arranca el coche.",
              "Cuando el motor funcione, desconecta las pinzas y guárdalo antes de moverte.",
              "Recárgalo en cuanto puedas.",
            ],
          },
          { note: "Guíate por los signos + y − de la batería, no solo por los colores. Si dudas o la batería está hinchada, rota o pierde líquido, no la toques y llama a la asistencia." },
        ],
      },
      {
        title: "Arrancador o pinzas",
        blocks: [
          { p: "Las pinzas necesitan otro coche con batería cargada. El arrancador te deja salir por tu cuenta, y muchos llevan protección contra picos de tensión. A cambio, tienes que acordarte de cargarlo: pierde carga aunque esté guardado, y el RACE aconseja recargarlo cada mes." },
          { p: "Muchos sirven también de linterna o de batería para el móvil. Es un extra cómodo, pero gasta la carga que querrás tener para el coche." },
        ],
      },
      {
        title: "Si la batería se descarga a menudo",
        blocks: [{ p: "El arrancador soluciona el apuro, no la causa. Si te pasa varias veces, pide que revisen la batería y el alternador." }],
      },
    ],
    products: [{ slug: "arrancador-baterias-coche", why: "Antes de comprarlo, comprueba en su ficha los amperios de pico y si vale para tu motor." }],
    sources: [
      { publisher: "RACE", title: "Batería portátil para el coche", url: "https://www.race.es/bateria-portatil-para-coche-arrancador" },
      { publisher: "Canal Motor Mapfre", title: "Arrancador de baterías para el coche: qué tipo necesitas", url: "https://www.motor.mapfre.es/consejos-practicos/consejos-de-mantenimiento/arrancador-baterias/" },
    ],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
  {
    slug: "lumenes-proyector-portatil",
    title: "Lúmenes de un proyector portátil: cómo no dejarte engañar",
    metaTitle: "Lúmenes de un proyector: ANSI, LED y fuente de luz",
    description: "Por qué 2.400 lúmenes LED pueden ser solo 1.000 ANSI, cómo comparar proyectores portátiles y qué más mirar antes de comprar uno.",
    group: "tecnologia",
    answer:
      "Compara siempre lúmenes ANSI, que miden la luz que llega a la pantalla. Los lúmenes «LED» o «de fuente de luz» dan cifras más altas para el mismo brillo. Si la ficha no dice de qué tipo son, desconfía del número.",
    sections: [
      {
        title: "Tres formas de contar lúmenes",
        blocks: [
          {
            table: {
              caption: "Tipos de lúmenes, según explica el fabricante BenQ",
              head: ["Tipo", "Qué mide", "¿Sirve para comparar?"],
              rows: [
                ["ANSI", "La luz que sale del proyector, promediando varios puntos de la pantalla", "Sí"],
                ["Fuente de luz", "La luz de la lámpara, el LED o el láser antes de formar la imagen", "No: siempre es mayor"],
                ["LED", "Una estimación del brillo que percibe el ojo. Multiplica el ANSI por entre 1,3 y 2,4", "No: el factor lo elige cada marca"],
              ],
            },
          },
          { p: "Un ejemplo: un proyector de 2.400 lúmenes LED puede quedarse en unos 1.000 ANSI si la marca aplicó el factor más alto, o en unos 1.850 con el más bajo." },
        ],
      },
      {
        title: "Qué puedes esperar de uno portátil",
        blocks: [
          { p: "La luz se reparte por toda la imagen: cuanto más grande la proyectas, más apagada se ve. La luz de la habitación también resta. Un proyector pequeño rinde de noche o con las persianas bajadas; con luz de día, la imagen se lava." },
          { p: "Al aire libre, espera a que anochezca del todo. Una pantalla blanca y lisa ayuda más que una pared con textura o color." },
        ],
      },
      {
        title: "Qué mirar además del brillo",
        blocks: [
          {
            list: [
              "Resolución nativa, no la «compatible» o «soportada». Un proyector puede aceptar vídeo 1080p y mostrarlo con menos detalle.",
              "Distancia para el tamaño que quieres. Mide tu habitación antes.",
              "Si lleva batería o necesita enchufe, y cuánto dura.",
              "El ruido del ventilador: lo vas a tener al lado.",
              "Entradas y aplicaciones. Con HDMI puedes conectar un reproductor de streaming.",
              "El altavoz. En los pequeños suele quedarse corto: mira si se puede conectar otro.",
            ],
          },
        ],
      },
    ],
    products: [
      { slug: "rekion-proyector-portatil", why: "Viene con pantalla de 60 pulgadas. Busca en su ficha si los lúmenes son ANSI y cuál es la resolución nativa." },
      { slug: "amazon-fire-tv-stick-hd", why: "Se conecta por HDMI, para ver plataformas de streaming en un proyector que no las tenga." },
    ],
    sources: [{ publisher: "BenQ", title: "Lúmenes ANSI, de fuente de luz y de LED", url: "https://www.benq.eu/es-es/knowledge-center/knowledge/finding-your-way-through-the-various-measures-of-brightness.html" }],
    publishedAt: "2026-12-25",
    reviewedAt: "2026-12-25",
  },
];

import { formatMonthDay } from "@/lib/format";

/**
 * Ideas para Reyes: productos del catálogo, por persona. La misma página vale todos los años:
 * nada de lo que se escribe aquí puede llevar fecha, precio ni plazo de entrega.
 * Mismas reglas que las guías (docs/GUIAS.md): los datos salen de product-profiles.ts y no se
 * da a entender que se ha probado nada. Un producto retirado deja de salir solo.
 */
export const REYES_PATH = "/ideas-para-reyes";
export const REYES_TITLE = "Ideas para Reyes";

export interface GiftSection {
  id: string;
  title: string;
  /** Para los accesos del principio de la página. */
  short: string;
  /** Qué conviene mirar antes de regalar algo de este grupo. */
  tip: string;
  products: { slug: string; why: string }[];
}

export const reyesSections: GiftSection[] = [
  {
    id: "ninos",
    title: "Para niños",
    short: "Niños",
    tip: "Mira la edad recomendada en la caja o en la ficha de Amazon, y si las pilas vienen incluidas.",
    products: [
      { slug: "little-live-pets-monito-mango", why: "Para quien juega a cuidar muñecos: toma el biberón, se cuelga y responde con sonidos. No es apto para menores de 3 años." },
      { slug: "cookeez-makery-pancake-treatz", why: "Para quien disfruta con las cocinitas y las sorpresas: se le da la vuelta a la tortita y aparece un peluche. No se puede elegir cuál, y lleva pilas de botón." },
      { slug: "play-doh-pack-24-botes", why: "Para tardes de manualidades: son 24 botes de plastilina de colores." },
    ],
  },
  {
    id: "familia",
    title: "Para jugar en familia",
    short: "Familia",
    tip: "En los juegos de palabras, comprueba que la edición está en español.",
    products: [{ slug: "quickstop-family", why: "Para partidas cortas, de unos 15 minutos por ronda, entre 2 y 7 personas. Hace falta leer con soltura." }],
  },
  {
    id: "cocina",
    title: "Para quien disfruta en la cocina",
    short: "Cocina",
    tip: "Antes de regalar un aparato grande, piensa dónde lo va a poner.",
    products: [
      { slug: "ninja-luxe-pro-3-en-1", why: "Para quien toma distintos tipos de café: hace espresso, café de filtro y café frío. Pesa más de 11 kg, así que mide antes la encimera." },
      { slug: "arcos-cuchillos-chuleteros", why: "Para quien junta a gente a la mesa: seis cuchillos de carne con mango de madera de haya." },
      { slug: "joseph-joseph-mandolina-multi-grip", why: "Para cortar patata, calabacín o pepino en láminas iguales. Trae un protector para los dedos: hay que usarlo siempre." },
      { slug: "chillys-switch", why: "Para quien se lleva batidos o bebidas frías: es un vaso térmico con pajita ancha de acero. Se lava a mano." },
    ],
  },
  {
    id: "tecnologia",
    title: "Para quien va siempre con el móvil",
    short: "Móvil",
    tip: "Pregunta qué móvil tiene: los cables y algunas funciones cambian de uno a otro.",
    products: [
      { slug: "soundcore-p31i-anker", why: "Para el transporte o para concentrarse: auriculares con cancelación de ruido y hasta 8 horas con ella puesta, según la marca." },
      { slug: "anker-zolo-20000", why: "Para viajes y días largos sin enchufe: batería externa con dos cables USB-C integrados. Un iPhone anterior al 15 necesita el suyo." },
      { slug: "anker-nano-ii-65w", why: "Para llevar un solo cargador: tiene tres puertos y vale para el móvil y para un portátil que pida hasta 65 W." },
    ],
  },
  {
    id: "cuidado",
    title: "Para cuidarse",
    short: "Cuidado personal",
    tip: "La cosmética es muy personal: mejor si ya sabes qué usa y qué le sienta bien.",
    products: [
      { slug: "philips-oneblade-360", why: "Para barba corta o de tres días: recorta, perfila y afeita, también en la ducha. El adaptador de enchufe no viene incluido." },
      { slug: "braun-recortadora-todo-en-uno-series-5", why: "Para quien se arregla la barba y también se corta el pelo en casa: llega a 21 mm." },
      { slug: "oral-b-io-9", why: "Para quien aprieta demasiado al cepillarse: avisa con un sensor y enseña las zonas que faltan." },
      { slug: "neutrogena-hydro-boost-gel", why: "Para quien nota pesadas las cremas: es una hidratante ligera, en gel." },
    ],
  },
];

/** Del 10 de diciembre al 6 de enero, hora de Madrid. Fuera de esos días la portada no la anuncia; la página sigue abierta para los enlaces ya compartidos. */
export function isReyesSeason(now: number): boolean {
  const day = formatMonthDay(now);
  return day >= "12-10" || day <= "01-06";
}

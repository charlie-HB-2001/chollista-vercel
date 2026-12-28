import type { GroupId } from "./category-groups";

export interface CategoryAdvice {
  /** Resumen para buscadores. */
  metaDescription: string;
  title: string;
  /** Consejos cortos. Resumen lo que explican, con sus fuentes, las guías enlazadas: no añaden datos nuevos. */
  points: { title: string; text: string }[];
}

/** Lo que conviene mirar antes de comprar en cada categoría. Mismas reglas que las guías: docs/GUIAS.md. */
export const categoryAdvice: Record<GroupId, CategoryAdvice> = {
  tecnologia: {
    metaDescription: "Cargadores, baterías, cámaras y accesorios para el coche en Amazon España, con lo que hay que mirar antes de comprar cada uno.",
    title: "Qué mirar antes de comprar tecnología",
    points: [
      { title: "Cargadores", text: "Los vatios que se anuncian son los de un solo puerto. Si vas a cargar varios aparatos a la vez, mira [cómo se reparten](/guias/cuantos-vatios-cargador-usb-c)." },
      { title: "Baterías externas", text: "Si viajas en avión, elige una de menos de 100 Wh y llévala siempre [en el equipaje de mano](/guias/bateria-externa-avion)." },
      { title: "Cámaras", text: "Dentro de casa y para uso personal no hay trámites. Si la cámara ve la calle o el rellano, o si en casa trabaja alguien, [hay normas que cumplir](/guias/camara-vigilancia-casa-normas)." },
      { title: "Proyectores", text: "Compara solo lúmenes ANSI. Las otras cifras [parecen más altas de lo que son](/guias/lumenes-proyector-portatil)." },
      { title: "Auriculares", text: "Si los usas en el transporte, la cancelación de ruido ayuda a [no subir tanto el volumen](/guias/volumen-seguro-auriculares)." },
      { title: "Para el coche", text: "Un soporte es legal si no tapa la vista, y [lo que se multa es tocar el móvil](/guias/soporte-movil-coche-multa). Un arrancador solo ayuda si [lo tienes cargado](/guias/arrancador-bateria-coche)." },
    ],
  },
  hogar: {
    metaDescription: "Aspiradoras, calefactores, detergentes y básicos de casa en Amazon España, con las cuentas que conviene hacer antes de elegir.",
    title: "Qué mirar antes de comprar para casa",
    points: [
      { title: "Calefactores", text: "Fíjate en los vatios, no en el «bajo consumo»: a igual potencia, todos dan el mismo calor. [Así se calcula lo que gastan](/guias/cuanto-consume-un-calefactor)." },
      { title: "Aspiradoras", text: "Si solo vas a tener una, la escoba sin cable es la más versátil. Un robot [no la sustituye](/guias/robot-aspirador-o-escoba)." },
      { title: "Detergentes", text: "Compara el precio por lavado y no el del envase. Las cápsulas [suelen salir más caras](/guias/detergente-capsulas-o-gel) que el gel o el polvo." },
      { title: "Lavavajillas", text: "Las pastillas cuestan menos que las cápsulas y lavan igual de bien. Con agua muy calcárea [sigue haciendo falta sal](/guias/pastillas-lavavajillas-o-gel)." },
      { title: "Papel y toallitas", text: "Las toallitas van siempre a la basura, [aunque ponga «biodegradable»](/guias/toallitas-inodoro)." },
      { title: "Packs grandes", text: "Divide el precio entre las unidades y compáralo con el formato normal: el grande no siempre sale mejor." },
    ],
  },
  cocina: {
    metaDescription: "Utensilios, cuchillos, vasos térmicos y cafeteras en Amazon España, y qué comprobar de cada uno antes de llevártelo a la cocina.",
    title: "Qué mirar antes de comprar para la cocina",
    points: [
      { title: "Limpieza", text: "Comprueba si va al lavavajillas. Algunos vasos térmicos, como el [Chilly's Switch](/producto/chillys-switch), solo se lavan a mano." },
      { title: "Tamaño", text: "Mide el hueco antes de elegir un aparato, también en altura si va debajo de un mueble." },
      { title: "Cuchillos", text: "Duran más si los lavas a mano y no los guardas sueltos. [Cómo cuidarlos](/guias/cuidar-cuchillos-cocina)." },
      { title: "Cortar", text: "Si buscas una mandolina, que traiga protector para los dedos, y úsalo siempre." },
      { title: "Tablas para descongelar", text: "Aceleran algo, pero lo seguro sigue siendo la nevera. [Cómo hacerlo sin riesgo](/guias/descongelar-alimentos)." },
    ],
  },
  belleza: {
    metaDescription: "Cremas, sérums, mascarillas y maquillaje en Amazon España, con lo que tiene que decir la etiqueta antes de que los uses en la cara.",
    title: "Qué mirar antes de comprar cosmética",
    points: [
      { title: "La etiqueta", text: "Tiene que indicar la empresa responsable en la Unión Europea y la lista de ingredientes. [Cómo leerla](/guias/etiqueta-cosmeticos)." },
      { title: "La caducidad", text: "El dibujo del tarro abierto dice cuántos meses dura desde que lo abres. Un envase grande no compensa si no lo vas a terminar." },
      { title: "Piel sensible", text: "Si te sientan mal los perfumes, lee los ingredientes antes de comprar: [los que más alergia dan se nombran uno a uno](/guias/etiqueta-cosmeticos)." },
    ],
  },
  "cuidado-personal": {
    metaDescription: "Recortadoras, depiladoras, cepillos e irrigadores dentales en Amazon España, y qué gasto en recambios hay detrás de cada uno.",
    title: "Qué mirar antes de comprar cuidado personal",
    points: [
      { title: "Los recambios", text: "En una afeitadora de cuchilla o en un cepillo eléctrico, el gasto sigue después de la compra. Mira cuánto cuestan y [cada cuánto se cambian](/guias/cepillo-electrico-o-manual)." },
      { title: "Barba o cuerpo entero", text: "Para barba corta basta con pocas longitudes. Si también te cortas el pelo, necesitas más. [Dos modelos comparados](/guias/recortadora-cuchilla-o-cabezales)." },
      { title: "Irrigadores", text: "Son un complemento. [No sustituyen al hilo](/guias/irrigador-dental) ni al cepillado." },
      { title: "En la ducha", text: "Comprueba que el fabricante diga que se puede usar en mojado, no solo que se puede aclarar." },
      { title: "El paquete", text: "Un mismo modelo se vende con distintos accesorios. Compara lo que incluye antes de comparar el precio." },
    ],
  },
  "ninos-familia": {
    metaDescription: "Juguetes, manualidades y juegos de mesa en Amazon España, y las tres cosas que hay que comprobar antes de regalarlos a un niño.",
    title: "Qué mirar antes de comprar un juguete",
    points: [
      { title: "La edad", text: "Si pone que no es apto para menores de tres años, es por seguridad, no por dificultad. [Qué más mirar en la etiqueta](/guias/juguetes-seguros)." },
      { title: "Las pilas", text: "Mira si vienen incluidas. Las de botón son muy peligrosas si un niño se las traga: comprueba que [haga falta una herramienta para abrir la tapa](/guias/juguetes-seguros)." },
      { title: "Hermanos pequeños", text: "Un juguete adecuado para el mayor puede tener piezas pequeñas para el bebé. Piensa también dónde se va a guardar." },
    ],
  },
  alimentacion: {
    metaDescription: "Comida, bebida y complementos alimenticios en Amazon España, con lo que tiene que decir la etiqueta y lo que conviene mirar antes de pedir.",
    title: "Qué mirar antes de comprar alimentación",
    points: [
      { title: "Complementos alimenticios", text: "No sustituyen a una dieta variada ni curan nada. La etiqueta tiene que decir la dosis diaria y sus advertencias: [así se lee](/guias/etiqueta-complementos-alimenticios)." },
      { title: "Si tomas medicación", text: "Pregunta antes a tu médico o farmacéutico, también durante el embarazo y para los niños. [Algunos complementos interactúan con medicamentos](/guias/etiqueta-complementos-alimenticios)." },
      { title: "Packs", text: "Divide el precio entre los litros, los kilos o las dosis y compáralo con el formato normal: el grande no siempre sale mejor." },
    ],
  },
  moda: {
    metaDescription: "Ropa, calzado y complementos en Amazon España, con lo que dice la etiqueta y lo que conviene saber de tallas y devoluciones antes de pedir.",
    title: "Qué mirar antes de comprar ropa y calzado",
    points: [
      { title: "La talla", text: "Cada marca talla a su manera. Compara la tabla de medidas con una prenda tuya que te quede bien, no solo el número." },
      { title: "El material", text: "La etiqueta de la ropa dice cuánto lleva de cada fibra, y la del calzado, de qué son el empeine, el forro y la suela. [Cómo leerlas](/guias/etiqueta-ropa-calzado-devolver)." },
      { title: "La devolución", text: "Al comprar por internet tienes 14 días para devolver, pero [el envío de vuelta puede correr de tu cuenta](/guias/etiqueta-ropa-calzado-devolver)." },
    ],
  },
};

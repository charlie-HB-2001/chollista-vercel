# Guías de compra y datos de las fichas

Páginas de `/guias`: explican qué mirar antes de elegir un producto y sirven para que la web aparezca en búsquedas que una lista de enlaces no responde. Google no da visibilidad a las páginas de afiliado que solo repiten lo que ya dice la tienda.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Textos, por temas | `src/data/guides/tecnologia.ts`, `casa.ts`, `personas.ts` y `diario.ts` |
| Forma de una guía | `src/data/guides/types.ts` |
| Orden y búsquedas (de una categoría, de un producto) | `src/data/guides/index.ts` |
| Páginas | `src/app/(web)/guias` |
| Comprobaciones | `tests/guides.test.tsx` |

Una guía nueva aparece sola en el índice, en su categoría, en las fichas de sus productos y en el mapa del sitio.

## Reglas para escribir

- **Redacción propia.** No se copian frases de las fuentes ni de Amazon.
- **Cada dato sale de una fuente** de la lista `sources`: organismos públicos, normas, fabricantes u organizaciones de consumidores. Las páginas de Amazon no sirven como fuente. Lo que no se pueda comprobar, no se escribe.
- **Sin precios, valoraciones ni descuentos** de productos. Las cuentas se explican con un ejemplo que diga que lo es.
- **Sin dar a entender que hemos probado algo.** La página ya avisa de que no.
- **La respuesta va primero**, en `answer`: dos o tres frases.
- **Los productos se retiran del catálogo.** El texto tiene que entenderse sin ellos, y `why` dice para qué sirve cada uno en esa guía, sin elogios.
- **Pocas y útiles.** Google penaliza las páginas hechas en serie. Antes de añadir una, comprueba que responde a una duda real y que aporta algo.
- **Enlaces internos:** `[texto](/ruta)`. Los externos van solo en `sources`.

## Consejos de las categorías

Cada página de categoría termina con unos consejos cortos (`src/data/category-advice.ts`). Resumen lo que ya explican las guías y enlazan a ellas. Un dato nuevo va primero en una guía, con su fuente.

## Revisarlas

`reviewedAt` es la última vez que se contrastó la guía con sus fuentes, y es la fecha que se enseña y la que recibe Google. Cámbiala solo después de contrastarla. Las que más cambian son las de normas: `bateria-externa-avion`, `soporte-movil-coche-multa`, `camara-vigilancia-casa-normas` y `descuento-real`.

## Datos del fabricante en las fichas

`src/data/product-profiles.ts` añade a la ficha de un producto los datos que publica su fabricante, para quién encaja y qué tener en cuenta. Las fichas que los tienen se ofrecen a Google; las demás llevan `noindex`.

- Van **por ASIN**: si en el panel se cambia el enlace de un producto a otro modelo, sus datos dejan de salir. Si se cambia el nombre o la dirección de la ficha, siguen.
- Valen las mismas reglas que para las guías. La fuente es la web o el manual del fabricante; una tienda, solo para un dato que él no dé.
- Antes de escribirlos hay que saber **el modelo exacto**. Si las fuentes se contradicen en un dato, no se pone.
- «Para quién encaja» y «Qué tener en cuenta» salen de esos datos. Son lo que hace útil la página: sin ellos sería una copia de la ficha del fabricante.

## Descripciones de lo que publica el bot

Lo que llega del grupo trae solo el nombre. `src/data/product-notes.ts` le pone, por ASIN, una descripción propia y corrige el nombre si está mal escrito. No sustituye a lo que se escriba en el panel.

- Si se conoce el modelo, el texto usa datos del fabricante y los cita en `sources`. Si no, no dice nada del producto: explica qué mirar antes de pedirlo.
- Estas fichas siguen con `noindex`: el texto es para quien recorre el listado. Para ofrecer una a Google hace falta un perfil completo.

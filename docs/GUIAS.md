# Guías de compra

Páginas de `/guias`: explican qué mirar antes de elegir un producto y sirven para que la web aparezca en búsquedas que una lista de enlaces no responde. Google no da visibilidad a las páginas de afiliado que solo repiten lo que ya dice la tienda.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Textos, por temas | `src/data/guides/tecnologia.ts`, `casa.ts` y `personas.ts` |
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

## Revisarlas

`reviewedAt` es la última vez que se contrastó la guía con sus fuentes, y es la fecha que se enseña y la que recibe Google. Cámbiala solo después de contrastarla. Las que más cambian son las de normas: `bateria-externa-avion`, `soporte-movil-coche-multa`, `camara-vigilancia-casa-normas` y `descuento-real`.

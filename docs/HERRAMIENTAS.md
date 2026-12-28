# Herramientas

Páginas de `/herramientas`: calculadoras, el detector de dropshipping y el sorteo de amigo invisible. Buscan atraer visitas desde Google y llevar a productos del catálogo que tienen que ver con la cuenta.

| Qué | Archivo |
|---|---|
| Textos, preguntas, productos y fuentes | `src/data/tools.ts` |
| Herramientas | `src/components/tools` |
| Cuentas | `src/lib/calculators.ts` |
| Señales y puntos del detector | `src/lib/dropshipping.ts` |
| Sorteo y enlaces | `src/lib/secret-santa.ts` |
| Páginas | `src/app/(web)/herramientas` |
| Comprobaciones | `tests/tools.test.ts`, `tests/calculators.test.ts`, `tests/secret-santa.test.ts` y `e2e/web.spec.ts` |

## Añadir una

1. Una ficha en `src/data/tools.ts`. Con ella sale en el índice, la portada, el mapa del sitio, el buscador y el recuento de pulsaciones.
2. Su componente en `src/components/tools`, enlazado en `herramientas/[slug]/page.tsx`, y su icono en `tool-list.tsx`.

## Reglas

- Las de las guías (`GUIAS.md`): redacción propia, datos con fuente, sin precios ni valoraciones de productos.
- **Los textos largos van en desplegables cerrados** (`Disclosure`): explicaciones, preguntas frecuentes y fuentes. A la vista quedan la herramienta y los productos.
- **Nada sale del navegador.** Lo dicen las páginas y la política de privacidad. No se guarda ni se envía lo que alguien escribe.
- **Llegan rellenas con un ejemplo**, y dicen que lo es. El precio de la luz (0,15 € por kWh) es una cifra redonda, no una tarifa.
- Una cifra que está en el texto y también en el código tiene una prueba que comprueba que coinciden.

## Detector de dropshipping

Del enlace solo salen la referencia (ASIN) y, si es largo, el nombre. No se abre Amazon: su licencia excluye las herramientas de extracción de datos. Lo demás lo contesta quien tiene la ficha delante. Empieza vacío, con un botón que enseña un ejemplo.

- **Son indicios.** La página no dice que un vendedor haga dropshipping, ni guarda ni publica resultados.
- **Los puntos** están en `POINTS`; una prueba comprueba que suman 100. La página no explica el reparto (lo quitó Carlos el 2026-12-28): solo se ven los puntos de cada señal en el resultado. El reparto es un criterio propio, sin medir todavía con casos reales.
- **Lo que dice de la política de Amazon** sale de su [anuncio a los vendedores](https://sellercentral.amazon.es/seller-forums/discussions/t/d503a5ac394c06c37821c419990b9c90). No va en las fuentes de la página porque la revisión automática las abre, y a Amazon no se entra.
- **Lo que envía Amazon** sale de su almacén: no se cuentan el plazo ni la dirección.

El filtro del bot (`GRUPO.md`) usa solo lo que se sabe sin preguntar: el nombre. Descarta los que figuran sin marca. El resto de señales necesitan datos que hoy no llegan:

| Dato | API de Amazon (Creators API) | API de afiliados de AliExpress |
|---|---|---|
| Nombre del vendedor | Sí, `offersV2.listings.merchantInfo` | — |
| Marca | Sí, `itemInfo.byLineInfo` | — |
| Quién lo envía y cuánto tarda | No | — |
| Opiniones y fecha de alta | No | — |
| Precio del producto parecido | — | Sí, buscando por palabras |

Comprobado el 2026-12-27 en la [documentación de Amazon](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/get-items). Lo de AliExpress viene de resúmenes de terceros: su documentación oficial no se ha podido abrir. Cuando haya acceso, confirmar los límites y si sus condiciones permiten usar los precios para comparar.

## Amigo invisible

El resultado de cada persona va en su enlace, detrás de la almohadilla, que el navegador no envía al servidor. Está codificado para que no se lea de un vistazo, pero no cifrado: quien abra el enlace de otro verá su resultado. El sorteo se conserva en la pestaña (`sessionStorage`) porque el móvil puede recargar la página al volver de WhatsApp.

No cambies el formato de los enlaces (`slipPath`) en Navidad: dejarían de abrirse los ya enviados.

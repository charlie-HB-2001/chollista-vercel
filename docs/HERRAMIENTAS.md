# Herramientas

Páginas de `/herramientas`: calculadoras y el sorteo de amigo invisible. Buscan atraer visitas desde Google y llevar a productos del catálogo que tienen que ver con la cuenta.

| Qué | Archivo |
|---|---|
| Textos, preguntas, productos y fuentes | `src/data/tools.ts` |
| Herramientas | `src/components/tools` |
| Cuentas | `src/lib/calculators.ts` |
| Sorteo y enlaces | `src/lib/secret-santa.ts` |
| Páginas | `src/app/(web)/herramientas` |
| Comprobaciones | `tests/tools.test.ts`, `tests/calculators.test.ts`, `tests/secret-santa.test.ts` y `e2e/web.spec.ts` |

## Añadir una

1. Una ficha en `src/data/tools.ts`. Con ella sale en el índice, la portada, el mapa del sitio, el buscador y el recuento de pulsaciones.
2. Su componente en `src/components/tools`, enlazado en `herramientas/[slug]/page.tsx`, y su icono en `tool-list.tsx`.

## Reglas

- Las de las guías (`GUIAS.md`): redacción propia, datos con fuente, sin precios ni valoraciones de productos.
- **Nada sale del navegador.** Lo dicen las páginas y la política de privacidad. No se guarda ni se envía lo que alguien escribe.
- **Llegan rellenas con un ejemplo**, y dicen que lo es. El precio de la luz (0,15 € por kWh) es una cifra redonda, no una tarifa.
- Una cifra que está en el texto y también en el código tiene una prueba que comprueba que coinciden.

## Amigo invisible

El resultado de cada persona va en su enlace, detrás de la almohadilla, que el navegador no envía al servidor. Está codificado para que no se lea de un vistazo, pero no cifrado: quien abra el enlace de otro verá su resultado. El sorteo se conserva en la pestaña (`sessionStorage`) porque el móvil puede recargar la página al volver de WhatsApp.

No cambies el formato de los enlaces (`slipPath`) en Navidad: dejarían de abrirse los ya enviados.

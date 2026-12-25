# Código de terceros

## telegram-bot-amazon

- Origen: https://github.com/LucaTNT/telegram-bot-amazon (commit `c68f434`).
- Autor: Luca Zorzi (@LucaTNT). Colaborador: Nitesh Sahni (@nsniteshsahni).
- Licencia: MIT, declarada en su `package.json` y en la cabecera de `index.js`. El repositorio no incluye el texto, que se reproduce abajo.
- Qué se ha adaptado: las formas de la dirección de una ficha (`src/lib/catalog/validators.ts`), y seguir la cadena de redirecciones de un enlace acortado y sustituirlo por su ficha (`src/lib/telegram/short-links.ts`).
- Qué cambia aquí: solo se pregunta a una lista cerrada de acortadores y solo se aceptan fichas de amazon.es.

```
MIT License

Copyright (c) Luca Zorzi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## pricewise: no se usa

https://github.com/adrianhajdin/pricewise no tiene licencia, así que su código no se puede copiar. Además, obtiene los precios rastreando Amazon, y las [normas de Amazon Afiliados](https://afiliados.amazon.es/help/operating/policies) no permiten ofrecer seguimiento ni avisos de precios.

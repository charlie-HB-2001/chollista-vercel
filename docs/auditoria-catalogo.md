# Auditoría del catálogo

21 de diciembre de 2026, paso 2 del documento 07. Solo revisa: no se ha cambiado ningún producto, enlace, estado ni etiqueta de afiliado.

## Resultado

| Grupo | Qué significa | Productos |
|---|---|---|
| **A** | El buscador muestra ese ASIN en amazon.es con un título que coincide | 33 |
| **B** | Coincide, pero el resultado es de otro país de Amazon, no de amazon.es | 9 |
| **C** | No se ha podido identificar: `pending_review` propuesto | 3 |
| Verificados abriendo la ficha en amazon.es | Lo único que cuenta como verificación | **0** |

- Hay 45 productos con 45 ASIN distintos. No hay duplicados de ASIN, nombre ni dirección interna.
- 43 están en Favoritos y 3 en Chollos. La Tapo C200 está en ambas secciones con una sola ficha.
- No se propone retirar ningún producto.
- Ningún producto tiene imagen (45 de 45 sin foto).

## Cómo se ha comprobado y qué límites tiene

Se ha buscado cada ASIN en un buscador web y se ha comparado el título que aparece con nuestra ficha. No se ha abierto ni rastreado Amazon, porque el documento 07 prohíbe el scraping. Por eso:

- Los grupos A y B son **indicios, no verificaciones**. El título puede ser antiguo y no dice si hay existencias.
- **No se ha comprobado si algún enlace está roto.** Para eso hay que abrir las fichas o tener la API de Amazon.
- El ASIN procede de resolver el enlace de la fuente el 20 de diciembre. No se ha repetido, para no generar visitas automáticas a enlaces de afiliado de otra persona.

Todos los enlaces son del mismo tipo: `https://www.amazon.es/dp/ASIN?tag=chollista0b-21`, construidos en `src/lib/amazon.ts`. En esta tabla se muestran sin etiqueta.

## Los cuatro casos ambiguos

| Producto | Qué se ha encontrado | Situación |
|---|---|---|
| Arrancador de baterías de coche | Nada: ni marca ni título asociados a B0H83KYMTF | **Sigue sin identificar** |
| Calefactor cerámico de bajo consumo | En amazon.es, un calefactor cerámico PTC de enchufe y bajo consumo | Coincide; sin marca en el título |
| Cepillos para juntas y rincones | En amazon.es, un juego de 10 cepillos para juntas | Coincide; sin marca en el título |
| Quickstop Family | En amazon.es, «ATM Gaming Quickstop Family» | Coincide; marca probable, ATM Gaming |

## Sin identificar (grupo C)

Hay que abrir estas tres fichas y anotar título y marca:

- [Arrancador de baterías de coche](https://www.amazon.es/dp/B0H83KYMTF): Sin marca y el ASIN no aparece en ninguna búsqueda.
- [Proyector portátil con pantalla de 60"](https://www.amazon.es/dp/B0HJRF547K): Hay fichas de REKION con pantalla de 60" bajo otros códigos. No se ha cambiado el ASIN.
- [Ariel PODS Todo en 1 (pack de 4)](https://www.amazon.es/dp/B0H1QGSTRV): El ASIN no aparece en ninguna búsqueda.

## Los tres chollos: pendientes de revisar vigencia

| Chollo | Publicado | Fecha de fin | Producto | Precio de la fuente, no actual |
|---|---|---|---|---|
| Cámara Tapo C200 | 14/12/2026 | Ninguna | Coincide (A) | 24,95 € |
| Monito interactivo Mango | 14/12/2026 | Ninguna | Coincide (A) | 28,73 € |
| Crema MIZON con colágeno | 20/12/2026 | Ninguna | Coincide (A) | 12,43 € |

- Los productos parecen correctos, pero **no hay ninguna prueba de que las ofertas sigan activas**. La web no muestra estos precios.
- El texto de la crema dice «a buen precio», copiado de la idea del mensaje original y sin precio verificado. Conviene quitarlo.
- Un [artículo de prensa](https://www.esdiario.com/compras/251103/171358/crema-coreana-colageno-marino-vendida-60-descuento-amazon.html) con fecha 251103 en su dirección ya daba 11,93 € frente a 29,99 €. El descuento del 59 % puede no ser excepcional.
- En los datos siguen como `published`. Pasarlos a `pending_review` los ocultaría y dejaría Chollos vacío, así que lo decide el propietario.

## Fichas que conviene precisar

- **Calefactor cerámico de bajo consumo:** El título no indica marca.
- **Calefactor ReadyWarm 1500:** El nombre completo es «1500 Max Ceramic».
- **Cepillos para juntas y rincones:** El título no indica marca. Son 10 unidades: la ficha no lo dice.
- **Cuchillos chuleteros:** Son 6 unidades: la ficha no lo dice.
- **SuperStay Vinyl Ink:** Es un tono concreto (35 Cheeky): la ficha no lo dice.
- **Mini depiladora facial:** Los títulos hablan de afeitadora o eliminador de vello; «depiladora» puede no ser exacto.
- **Cepillo eléctrico iO 9:** Es la edición rosa: la ficha no lo dice.
- **Papel higiénico Nicky Ultrasoft:** Son 12 rollos: revisar «formato ahorro» en la descripción.
- **Quickstop Family:** Marca probable: ATM Gaming.

## Inventario

Todas las fichas están `active`, con enlace `resolved` y sin imagen.

| N.º | Producto | Marca | Categoría | ASIN | Publicado en | Fuente | Grupo |
|---|---|---|---|---|---|---|---|
| 1 | Fire TV Stick HD | Amazon | Tecnología | [B0DJGCX6Q2](https://www.amazon.es/dp/B0DJGCX6Q2) | Favoritos | Lista achoesgratiss | B |
| 2 | Auriculares Soundcore P31i | Anker | Tecnología | [B0FNWCYLZN](https://www.amazon.es/dp/B0FNWCYLZN) | Favoritos | Lista achoesgratiss | A |
| 3 | Cámara de vigilancia Tapo C200 | TP-Link Tapo | Tecnología | [B07XLML2YS](https://www.amazon.es/dp/B07XLML2YS) | Favoritos y Chollos | Lista achoesgratiss | A |
| 4 | Cargador Anker Nano II 65 W | Anker | Tecnología | [B09LLRNGSD](https://www.amazon.es/dp/B09LLRNGSD) | Favoritos | Lista achoesgratiss | A |
| 5 | Batería externa Anker Zolo 20.000 mAh | Anker | Tecnología | [B0DSZKKJTK](https://www.amazon.es/dp/B0DSZKKJTK) | Favoritos | Lista achoesgratiss | B |
| 6 | Soporte de móvil para el coche | Cellularline | Tecnología | [B01IQODSRS](https://www.amazon.es/dp/B01IQODSRS) | Favoritos | Lista achoesgratiss | A |
| 7 | Arrancador de baterías de coche | — | Tecnología | [B0H83KYMTF](https://www.amazon.es/dp/B0H83KYMTF) | Favoritos | Lista achoesgratiss | C |
| 8 | Proyector portátil con pantalla de 60" | REKION | Tecnología | [B0HJRF547K](https://www.amazon.es/dp/B0HJRF547K) | Favoritos | Lista achoesgratiss | C |
| 9 | Aspiradora sin cable | Syntecno | Limpieza y hogar | [B0H2Q6G2MK](https://www.amazon.es/dp/B0H2Q6G2MK) | Favoritos | Lista achoesgratiss | A |
| 10 | Aspiradora de mano 30 kPa | Piarhlie | Limpieza y hogar | [B0HPLCQZSW](https://www.amazon.es/dp/B0HPLCQZSW) | Favoritos | Lista achoesgratiss | A |
| 11 | Robot aspirador y friegasuelos M1 | Lefant | Limpieza y hogar | [B0FQPD78WL](https://www.amazon.es/dp/B0FQPD78WL) | Favoritos | Lista achoesgratiss | B |
| 12 | Calefactor cerámico de bajo consumo | — | Limpieza y hogar | [B0HDXVJTQ9](https://www.amazon.es/dp/B0HDXVJTQ9) | Favoritos | Lista achoesgratiss | A |
| 13 | Calefactor ReadyWarm 1500 | Cecotec | Limpieza y hogar | [B0BPYVWS6Y](https://www.amazon.es/dp/B0BPYVWS6Y) | Favoritos | Lista achoesgratiss | A |
| 14 | Paños de microfibra (12 unidades) | AIDEA | Limpieza y hogar | [B07ZDRVRPP](https://www.amazon.es/dp/B07ZDRVRPP) | Favoritos | Lista achoesgratiss | A |
| 15 | Plumero con recambios | Pronto | Limpieza y hogar | [B001BRTLFQ](https://www.amazon.es/dp/B001BRTLFQ) | Favoritos | Lista achoesgratiss | A |
| 16 | Cepillos para juntas y rincones | — | Limpieza y hogar | [B0FWZHHJHY](https://www.amazon.es/dp/B0FWZHHJHY) | Favoritos | Lista achoesgratiss | A |
| 17 | Cuchillos mondadores (6 unidades) | Arcos | Cocina | [B072FGV2YH](https://www.amazon.es/dp/B072FGV2YH) | Favoritos | Lista achoesgratiss | A |
| 18 | Cuchillos chuleteros | Arcos | Cocina | [B005LR73R0](https://www.amazon.es/dp/B005LR73R0) | Favoritos | Lista achoesgratiss | A |
| 19 | Tabla de descongelación rápida | InnovaGoods | Cocina | [B07BXTS27X](https://www.amazon.es/dp/B07BXTS27X) | Favoritos | Lista achoesgratiss | A |
| 20 | Porta embutidos (set de 4) | TATAY | Cocina | [B09HV438VV](https://www.amazon.es/dp/B09HV438VV) | Favoritos | Lista achoesgratiss | A |
| 21 | Mandolina Multi-Grip | Joseph Joseph | Cocina | [B07YGZYLG8](https://www.amazon.es/dp/B07YGZYLG8) | Favoritos | Lista achoesgratiss | A |
| 22 | Vaso Switch | Chilly's | Cocina | [B0D1ZS6SLJ](https://www.amazon.es/dp/B0D1ZS6SLJ) | Favoritos | Lista achoesgratiss | B |
| 23 | Cafetera Luxe Pro 3 en 1 | Ninja | Cocina | [B0DFCSJF35](https://www.amazon.es/dp/B0DFCSJF35) | Favoritos | Lista achoesgratiss | A |
| 24 | Jelly Cream con colágeno | medicube | Belleza | [B0CM2PPNMW](https://www.amazon.es/dp/B0CM2PPNMW) | Favoritos | Lista achoesgratiss | B |
| 25 | Capsule Cream con vitamina C | medicube | Belleza | [B0D2Z3GGCY](https://www.amazon.es/dp/B0D2Z3GGCY) | Favoritos | Lista achoesgratiss | A |
| 26 | Revitalift Filler sérum | L'Oréal Paris | Belleza | [B08B21PRLM](https://www.amazon.es/dp/B08B21PRLM) | Favoritos | Lista achoesgratiss | A |
| 27 | Mascarilla Radiant Vita C | BIODANCE | Belleza | [B0DPM1D9N2](https://www.amazon.es/dp/B0DPM1D9N2) | Favoritos | Lista achoesgratiss | A |
| 28 | Hydro Boost gel de agua | Neutrogena | Belleza | [B01MF9YDQN](https://www.amazon.es/dp/B01MF9YDQN) | Favoritos | Lista achoesgratiss | A |
| 29 | SuperStay Vinyl Ink | Maybelline | Belleza | [B09NQG78ND](https://www.amazon.es/dp/B09NQG78ND) | Favoritos | Lista achoesgratiss | A |
| 30 | OneBlade 360 | Philips | Cuidado personal | [B0DXLBZF4Q](https://www.amazon.es/dp/B0DXLBZF4Q) | Favoritos | Lista achoesgratiss | B |
| 31 | Recortadora todo en uno Series 5 | Braun | Cuidado personal | [B0DQWQJ1MY](https://www.amazon.es/dp/B0DQWQJ1MY) | Favoritos | Lista achoesgratiss | A |
| 32 | Mini depiladora facial | Braun | Cuidado personal | [B0H1CWKZ8J](https://www.amazon.es/dp/B0H1CWKZ8J) | Favoritos | Lista achoesgratiss | B |
| 33 | Cepillo eléctrico iO 9 | Oral-B | Cuidado personal | [B0B5FFT1BQ](https://www.amazon.es/dp/B0B5FFT1BQ) | Favoritos | Lista achoesgratiss | B |
| 34 | Irrigador dental portátil | Zealza | Cuidado personal | [B0H28J8BYM](https://www.amazon.es/dp/B0H28J8BYM) | Favoritos | Lista achoesgratiss | A |
| 35 | Detergente Colon gel (134 dosis) | Colon | Básicos de casa | [B01BMCT1ZY](https://www.amazon.es/dp/B01BMCT1ZY) | Favoritos | Lista achoesgratiss | A |
| 36 | Ariel PODS Todo en 1 (pack de 4) | Ariel | Básicos de casa | [B0H1QGSTRV](https://www.amazon.es/dp/B0H1QGSTRV) | Favoritos | Lista achoesgratiss | C |
| 37 | Finish Ultimate Infinity Shine (100) | Finish | Básicos de casa | [B09QXMZHV8](https://www.amazon.es/dp/B09QXMZHV8) | Favoritos | Lista achoesgratiss | B |
| 38 | Papel higiénico Nicky Ultrasoft | Nicky | Básicos de casa | [B00XA18ANA](https://www.amazon.es/dp/B00XA18ANA) | Favoritos | Lista achoesgratiss | A |
| 39 | Papel higiénico Foxy Seda (30 rollos) | Foxy | Básicos de casa | [B07CC6SWQM](https://www.amazon.es/dp/B07CC6SWQM) | Favoritos | Lista achoesgratiss | A |
| 40 | Toallitas Dodot Pure Aqua (1.152 unidades) | Dodot | Básicos de casa | [B0DP7K72L5](https://www.amazon.es/dp/B0DP7K72L5) | Favoritos | Lista achoesgratiss | A |
| 41 | Play-Doh pack de 24 botes | Play-Doh | Niños y familia | [B0797GCR6W](https://www.amazon.es/dp/B0797GCR6W) | Favoritos | Lista achoesgratiss | A |
| 42 | Cookeez Makery Pancake Treatz | Cookeez Makery | Niños y familia | [B0CPMDPPTT](https://www.amazon.es/dp/B0CPMDPPTT) | Favoritos | Lista achoesgratiss | A |
| 43 | Quickstop Family | — | Niños y familia | [B0F33P8VJ6](https://www.amazon.es/dp/B0F33P8VJ6) | Favoritos | Lista achoesgratiss | A |
| 44 | Monito interactivo Mango | Little Live Pets | Niños y familia | [B0CPMDY8GL](https://www.amazon.es/dp/B0CPMDY8GL) | Chollos | Chollos.docx | A |
| 45 | Crema facial con colágeno | MIZON | Belleza | [B07TXV26WD](https://www.amazon.es/dp/B07TXV26WD) | Chollos | Chollos.docx | A |

## Título encontrado para cada ASIN

Resumen del título que muestra el buscador, traducido cuando hacía falta.

| Producto | Título encontrado | Observación |
|---|---|---|
| Fire TV Stick HD | Amazon Fire TV Stick HD (última generación) (amazon.fr) | — |
| Auriculares Soundcore P31i | Soundcore P31i by Anker, cancelación de ruido (amazon.es) | — |
| Cámara de vigilancia Tapo C200 | Tapo C200 (amazon.es) | — |
| Cargador Anker Nano II 65 W | Anker Nano II, cargador USB-C 65 W con 3 puertos (amazon.es) | — |
| Batería externa Anker Zolo 20.000 mAh | Anker Zolo 20.000 mAh, 45 W, 2 cables USB-C (amazon.de) | — |
| Soporte de móvil para el coche | cellularline Car Holder (Handysmart), rejilla de ventilación (amazon.es) | — |
| Arrancador de baterías de coche | No aparece | Sin marca y el ASIN no aparece en ninguna búsqueda |
| Proyector portátil con pantalla de 60" | No aparece | Hay fichas de REKION con pantalla de 60" bajo otros códigos. No se ha cambiado el ASIN |
| Aspiradora sin cable | Syntecno, aspiradora de varilla sin cable (amazon.es) | — |
| Aspiradora de mano 30 kPa | Piarhlie 30 kPa, aspiradora de mano (amazon.es) | — |
| Robot aspirador y friegasuelos M1 | Lefant M1, robot aspirador y friegasuelos (amazon.it) | — |
| Calefactor cerámico de bajo consumo | Calefactor de bajo consumo, enchufe, 2 niveles, cerámico PTC (amazon.es) | El título no indica marca |
| Calefactor ReadyWarm 1500 | Cecotec ReadyWarm 1500 Max Ceramic, 1500 W (amazon.es) | El nombre completo es «1500 Max Ceramic» |
| Paños de microfibra (12 unidades) | AIDEA, 12 paños de microfibra 30 x 30 cm (amazon.es) | — |
| Plumero con recambios | Pronto, 1 plumero + 2 recambios (amazon.es) | — |
| Cepillos para juntas y rincones | 10 cepillos de limpieza para juntas (amazon.es) | El título no indica marca. Son 10 unidades: la ficha no lo dice |
| Cuchillos mondadores (6 unidades) | Arcos, 6 cuchillos mondadores de 100 mm, Serie Nova (amazon.es) | — |
| Cuchillos chuleteros | Arcos, 6 cuchillos chuleteros, Serie Mesa (amazon.es) | Son 6 unidades: la ficha no lo dice |
| Tabla de descongelación rápida | InnovaGoods, tabla de descongelación rápida (amazon.es) | — |
| Porta embutidos (set de 4) | Tatay Fresh, set de 4 porta embutidos (amazon.es) | — |
| Mandolina Multi-Grip | Joseph Joseph Multi-Grip, mandolina, verde (amazon.es) | — |
| Vaso Switch | Chilly's Switch, vaso con pajita ancha, 500 ml (amazon.co.uk) | — |
| Cafetera Luxe Pro 3 en 1 | Ninja Luxe Pro 3 en 1 ES701EU (amazon.es) | — |
| Jelly Cream con colágeno | medicube Collagen Jelly Cream, 110 ml (amazon.it) | — |
| Capsule Cream con vitamina C | medicube Capsule Cream, Deep Vitamin C (amazon.es) | — |
| Revitalift Filler sérum | L'Oréal Paris Revitalift Filler, sérum, 30 ml (amazon.es) | — |
| Mascarilla Radiant Vita C | BIODANCE Radiant Vita C, 4 mascarillas (amazon.es) | — |
| Hydro Boost gel de agua | Neutrogena Hydro Boost gel de agua, 50 ml (amazon.es) | — |
| SuperStay Vinyl Ink | Maybelline SuperStay Vinyl Ink, 35 Cheeky (amazon.es) | Es un tono concreto (35 Cheeky): la ficha no lo dice |
| OneBlade 360 | Philips OneBlade 360 cara y cuerpo, QP2824/31 (amazon.ie) | — |
| Recortadora todo en uno Series 5 | Braun All-in-One Series 5, AIO5565 (amazon.es) | — |
| Mini depiladora facial | Braun Mini FS1005, afeitadora facial (amazon.fr) | Los títulos hablan de afeitadora o eliminador de vello; «depiladora» puede no ser exacto |
| Cepillo eléctrico iO 9 | Oral-B iO 9, edición especial Pink Quartz (amazon.de) | Es la edición rosa: la ficha no lo dice |
| Irrigador dental portátil | Zealza, irrigador dental portátil (amazon.es) | — |
| Detergente Colon gel (134 dosis) | Colon Profesional, gel, 134 dosis, 9 kg (amazon.es) | — |
| Ariel PODS Todo en 1 (pack de 4) | No aparece | El ASIN no aparece en ninguna búsqueda |
| Finish Ultimate Infinity Shine (100) | Finish Ultimate Infinity Shine, 100 pastillas, limón (amazon.it) | — |
| Papel higiénico Nicky Ultrasoft | Nicky Ultrasoft, 12 rollos, 2 capas (amazon.es) | Son 12 rollos: revisar «formato ahorro» en la descripción |
| Papel higiénico Foxy Seda (30 rollos) | Foxy Seda, papel higiénico (amazon.es) | — |
| Toallitas Dodot Pure Aqua (1.152 unidades) | Dodot Pure Aqua, 1.152 toallitas (24 x 48) (amazon.es) | — |
| Play-Doh pack de 24 botes | Play-Doh, pack de 24 botes (amazon.es) | — |
| Cookeez Makery Pancake Treatz | Cookeez Makery Pancake Treatz (amazon.es) | — |
| Quickstop Family | ATM Gaming Quickstop Family, desde 6 años (amazon.es) | Marca probable: ATM Gaming |
| Monito interactivo Mango | Little Live Pets, My Baby Monkey, más de 50 sonidos (amazon.es) | — |
| Crema facial con colágeno | Mizon Collagen Power Lifting Cream, 75 ml, 75 % colágeno marino (amazon.es) | — |

# Estado de los enlaces de Amazon

Revisión: 20 de diciembre de 2026.

**Método.** Cada ASIN se obtuvo resolviendo el enlace corto original (amzlink.to) de la fuente hasta su ficha de `amazon.es/dp/ASIN`. Se guarda solo el ASIN y la web construye la URL limpia `https://www.amazon.es/dp/ASIN`, sin etiquetas de afiliado de terceros.

**Estados.** `resolved` = el ASIN procede del enlace original y apunta a amazon.es; falta abrir la ficha y confirmar el título a ojo (amazon.es devuelve una página de control antibots a las peticiones automáticas, así que hay que hacerlo en un navegador). `verified` = título confirmado. `pending_review` = sin enlace.

Con la API de Amazon activa, los productos cuyo título menciona la marca esperada pasan solos a `verified` (ver README). La columna «Estado» recoge el estado inicial.

| Producto | Marca | Categoría | ASIN | Enlace | Estado |
|---|---|---|---|---|---|
| Fire TV Stick HD | Amazon | tecnologia | B0DJGCX6Q2 | https://www.amazon.es/dp/B0DJGCX6Q2 | resolved |
| Auriculares Soundcore P31i | Anker | tecnologia | B0FNWCYLZN | https://www.amazon.es/dp/B0FNWCYLZN | resolved |
| Cámara de vigilancia Tapo C200 | TP-Link Tapo | tecnologia | B07XLML2YS | https://www.amazon.es/dp/B07XLML2YS | resolved |
| Cargador Anker Nano II 65 W | Anker | tecnologia | B09LLRNGSD | https://www.amazon.es/dp/B09LLRNGSD | resolved |
| Batería externa Anker Zolo 20.000 mAh | Anker | tecnologia | B0DSZKKJTK | https://www.amazon.es/dp/B0DSZKKJTK | resolved |
| Soporte de móvil para el coche | Cellularline | tecnologia | B01IQODSRS | https://www.amazon.es/dp/B01IQODSRS | resolved |
| Arrancador de baterías de coche | — | tecnologia | B0H83KYMTF | https://www.amazon.es/dp/B0H83KYMTF | resolved |
| Proyector portátil con pantalla de 60" | REKION | tecnologia | B0HJRF547K | https://www.amazon.es/dp/B0HJRF547K | resolved |
| Aspiradora sin cable | Syntecno | limpieza-hogar | B0H2Q6G2MK | https://www.amazon.es/dp/B0H2Q6G2MK | resolved |
| Aspiradora de mano 30 kPa | Piarhlie | limpieza-hogar | B0HPLCQZSW | https://www.amazon.es/dp/B0HPLCQZSW | resolved |
| Robot aspirador y friegasuelos M1 | Lefant | limpieza-hogar | B0FQPD78WL | https://www.amazon.es/dp/B0FQPD78WL | resolved |
| Calefactor cerámico de bajo consumo | — | limpieza-hogar | B0HDXVJTQ9 | https://www.amazon.es/dp/B0HDXVJTQ9 | resolved |
| Calefactor ReadyWarm 1500 | Cecotec | limpieza-hogar | B0BPYVWS6Y | https://www.amazon.es/dp/B0BPYVWS6Y | resolved |
| Paños de microfibra (12 unidades) | AIDEA | limpieza-hogar | B07ZDRVRPP | https://www.amazon.es/dp/B07ZDRVRPP | resolved |
| Plumero con recambios | Pronto | limpieza-hogar | B001BRTLFQ | https://www.amazon.es/dp/B001BRTLFQ | resolved |
| Cepillos para juntas y rincones | — | limpieza-hogar | B0FWZHHJHY | https://www.amazon.es/dp/B0FWZHHJHY | resolved |
| Cuchillos mondadores (6 unidades) | Arcos | cocina | B072FGV2YH | https://www.amazon.es/dp/B072FGV2YH | resolved |
| Cuchillos chuleteros | Arcos | cocina | B005LR73R0 | https://www.amazon.es/dp/B005LR73R0 | resolved |
| Tabla de descongelación rápida | InnovaGoods | cocina | B07BXTS27X | https://www.amazon.es/dp/B07BXTS27X | resolved |
| Porta embutidos (set de 4) | TATAY | cocina | B09HV438VV | https://www.amazon.es/dp/B09HV438VV | resolved |
| Mandolina Multi-Grip | Joseph Joseph | cocina | B07YGZYLG8 | https://www.amazon.es/dp/B07YGZYLG8 | resolved |
| Vaso Switch | Chilly's | cocina | B0D1ZS6SLJ | https://www.amazon.es/dp/B0D1ZS6SLJ | resolved |
| Cafetera Luxe Pro 3 en 1 | Ninja | cocina | B0DFCSJF35 | https://www.amazon.es/dp/B0DFCSJF35 | resolved |
| Jelly Cream con colágeno | medicube | belleza | B0CM2PPNMW | https://www.amazon.es/dp/B0CM2PPNMW | resolved |
| Capsule Cream con vitamina C | medicube | belleza | B0D2Z3GGCY | https://www.amazon.es/dp/B0D2Z3GGCY | resolved |
| Revitalift Filler sérum | L'Oréal Paris | belleza | B08B21PRLM | https://www.amazon.es/dp/B08B21PRLM | resolved |
| Mascarilla Radiant Vita C | BIODANCE | belleza | B0DPM1D9N2 | https://www.amazon.es/dp/B0DPM1D9N2 | resolved |
| Hydro Boost gel de agua | Neutrogena | belleza | B01MF9YDQN | https://www.amazon.es/dp/B01MF9YDQN | resolved |
| SuperStay Vinyl Ink | Maybelline | belleza | B09NQG78ND | https://www.amazon.es/dp/B09NQG78ND | resolved |
| OneBlade 360 | Philips | cuidado-personal | B0DXLBZF4Q | https://www.amazon.es/dp/B0DXLBZF4Q | resolved |
| Recortadora todo en uno Series 5 | Braun | cuidado-personal | B0DQWQJ1MY | https://www.amazon.es/dp/B0DQWQJ1MY | resolved |
| Mini depiladora facial | Braun | cuidado-personal | B0H1CWKZ8J | https://www.amazon.es/dp/B0H1CWKZ8J | resolved |
| Cepillo eléctrico iO 9 | Oral-B | cuidado-personal | B0B5FFT1BQ | https://www.amazon.es/dp/B0B5FFT1BQ | resolved |
| Irrigador dental portátil | Zealza | cuidado-personal | B0H28J8BYM | https://www.amazon.es/dp/B0H28J8BYM | resolved |
| Detergente Colon gel (134 dosis) | Colon | basicos-casa | B01BMCT1ZY | https://www.amazon.es/dp/B01BMCT1ZY | resolved |
| Ariel PODS Todo en 1 (pack de 4) | Ariel | basicos-casa | B0H1QGSTRV | https://www.amazon.es/dp/B0H1QGSTRV | resolved |
| Finish Ultimate Infinity Shine (100) | Finish | basicos-casa | B09QXMZHV8 | https://www.amazon.es/dp/B09QXMZHV8 | resolved |
| Papel higiénico Nicky Ultrasoft | Nicky | basicos-casa | B00XA18ANA | https://www.amazon.es/dp/B00XA18ANA | resolved |
| Papel higiénico Foxy Seda (30 rollos) | Foxy | basicos-casa | B07CC6SWQM | https://www.amazon.es/dp/B07CC6SWQM | resolved |
| Toallitas Dodot Pure Aqua (1.152 unidades) | Dodot | basicos-casa | B0DP7K72L5 | https://www.amazon.es/dp/B0DP7K72L5 | resolved |
| Play-Doh pack de 24 botes | Play-Doh | ninos-familia | B0797GCR6W | https://www.amazon.es/dp/B0797GCR6W | resolved |
| Cookeez Makery Pancake Treatz | Cookeez Makery | ninos-familia | B0CPMDPPTT | https://www.amazon.es/dp/B0CPMDPPTT | resolved |
| Quickstop Family | — | ninos-familia | B0F33P8VJ6 | https://www.amazon.es/dp/B0F33P8VJ6 | resolved |
| Monito interactivo Mango | Little Live Pets | ninos-familia | B0CPMDY8GL | https://www.amazon.es/dp/B0CPMDY8GL | resolved |
| Crema facial con colágeno | MIZON | belleza | B07TXV26WD | https://www.amazon.es/dp/B07TXV26WD | resolved |

## Pendiente

- Todos los `resolved`: abrir cada enlace y confirmar que el título coincide (especialmente los genéricos: arrancador de baterías, calefactor cerámico, cepillos para juntas, Quickstop Family).
- Precios, descuentos y valoraciones de los tres chollos: proceden de Chollos.docx (14 y 20 de diciembre de 2026) y no están verificados. La web los muestra como «precio de referencia» y no muestra las valoraciones.

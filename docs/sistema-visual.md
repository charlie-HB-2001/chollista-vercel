# Sistema visual

22 de diciembre de 2026, documento 07. Diseño aprobado por el propietario en el paso 4. El paso 5 aplica lo compartido y los pasos 6, 7 y 8, las pantallas de Inicio, Chollos, Favoritos y categorías. Se añadió al dibujo una nota que explica «Sin verificar», el aviso de precio en cada chollo y seis favoritos en la portada, uno por categoría. La guía de uso vigente es `COMPONENTES.md`.

Pantallas dibujadas: https://claude.ai/artifact/FsPFA5n7bXjiTdi82g44k3 (privadas del propietario). Usan productos y recuentos reales. El buscador, los filtros, las vistas y los menús funcionan. Los botones «Ver en Amazon» abren la ficha sin etiqueta de afiliado, para no registrar visitas de prueba; en la web la etiqueta no cambia.

## Qué se conserva y qué cambia

Se conservan todas las rutas, productos, enlaces, textos legales, filtros en la dirección, atajos de teclado y reglas de precios.

| Hoy | Propuesta | Motivo |
|---|---|---|
| Cada bloque es una caja sobre fondo gris | Un panel blanco único. Los chollos son filas separadas por líneas; los favoritos, tarjetas compactas | Menos marcos y más contenido a la vista |
| Dos buscadores en Chollos y en Favoritos | Uno en la cabecera, que indica dónde busca: «En Chollos», «En Favoritos» | Evita dudar entre dos campos |
| Logotipo en el menú lateral | Cabecera completa con logotipo, buscador y «Cómo funciona» | Lo pide el documento 07 |
| Todos los iconos en azul | Un tono por categoría, siempre junto a su nombre | Sin fotos, ayuda a distinguir productos |
| En móvil, una tarjeta grande por favorito | Una fila por favorito, sin descripción | El listado completo se acorta mucho |
| «Sin verificar» al pie de la tarjeta | Etiqueta junto a la fecha | Se ve antes de pulsar |
| Enlaces legales en el menú y en el pie | Solo en el pie y en el menú de móvil | Evita repetirlos |
| Tipografía Inter | Tipografía Geist | Números y títulos más compactos; se sirve desde la propia web |

## Colores

| Nombre actual | Hoy | Propuesto |
|---|---|---|
| `canvas` | `#f5f7fb` | `#f3f6fb` |
| `panel` | `#ffffff` | `#ffffff` |
| `subtle` | `#eef2f8` | `#eef3fa` |
| `hover` | `#e8edf5` | `#e6ecf5` |
| `line` | `#e2e7ef` | `#dfe6f0` |
| `line-field` (nuevo) | | `#7f8da3` |
| `ink` | `#0f1a2e` | `#1c2739` |
| `ink-soft` | `#414b5d` | `#3f4c61` |
| `muted` | `#5c6678` | `#55637a` |
| `accent` | `#2f6fb8` | `#2f66c4` |
| `accent-strong` | `#1f5799` | `#1f4c9c` |
| `accent-soft` | `#e3edfb` | `#e5eefd` |
| `active` (nuevo) | | `#dbe7fb` |
| `positive` y suave | `#176540`, `#e6f4ec` | `#1b7049`, `#e4f4eb` |
| `warning` y suave | `#7a4a00`, `#fdf1dc` | `#7d4b0c`, `#fdf1dd` |
| `danger` y suave (nuevos) | | `#a33a3a`, `#fdecec` |

| Categoría | Fondo | Icono |
|---|---|---|
| Tecnología | `#e5eefd` | `#285ab0` |
| Hogar | `#dff3ef` | `#0d655d` |
| Cocina | `#fdeadf` | `#97451a` |
| Belleza | `#fce8ef` | `#a1385a` |
| Cuidado personal | `#ece9fb` | `#5a45aa` |
| Niños y familia | `#eff3d8` | `#56641a` |

Las 30 combinaciones de texto e iconos comprobadas superan 4,5:1; la más baja es 5,33:1. El borde de los campos supera 3:1 (3,36 sobre blanco y 3,11 sobre el fondo).

La muestra de colores del documento 07 se ha ajustado porque tres combinaciones no llegaban a 4,5:1: texto secundario sobre superficie suave (4,35), acento sobre acento suave (4,22) y aviso sobre blanco (4,43).

## Medidas

| Elemento | Valor |
|---|---|
| Tamaños de texto | 34 portada, 28 página, 20 sección, 16 producto, 15 lectura, 13 detalle |
| Radios | 10 botones, 12 campos e iconos, 14 tarjetas, 20 panel, completo en filtros y etiquetas |
| Altura de controles | 44 px en móvil; 36 a 44 px en escritorio |
| Sombras | Solo en menús desplegables, paneles y el botón de vista activo |
| Movimiento | 150 ms en color y borde; panel de filtros 200 ms. Se desactiva si la persona pide menos movimiento |
| Ancho | Menú lateral desde 1024 px; barra inferior por debajo de 768 px |

## Mapa de pantallas

| Pantalla | Ruta | Qué cambia |
|---|---|---|
| Inicio | `/` | Titular en una línea, dos accesos, chollos, categorías, favoritos y cómo funciona. Dibujada |
| Chollos | `/chollos` | Filas anchas; filtros por categoría, estado y orden. Dibujada, con panel de filtros en móvil |
| Favoritos | `/favoritos` | Tarjetas compactas agrupadas por categoría; filas en móvil. Dibujada |
| Categoría | `/categoria/…` (6) | Dibujada. Misma estructura que Favoritos, con el nombre y el tono de la categoría. Sus chollos van primero |
| Ficha | `/producto/…` (45) | Añadida en el paso 9. Imagen o icono, descripción, estado, fechas, botón de Amazon y tres relacionados |
| Textos | `/sobre-nosotros`, `/transparencia`, `/aviso-legal`, `/privacidad` | Mismo contenido, dentro del panel y en una columna de lectura |
| No encontrada y error | | Mensaje, buscador y vuelta a Inicio |
| Sin resultados y carga | | Dibujados en la lámina del sistema |

Entre 768 y 1023 px se mantiene el menú desplegable actual con las secciones en la cabecera.

## Componentes

No se crean versiones paralelas: se modifican los existentes.

| Componente | Cambio previsto | Paso |
|---|---|---|
| `globals.css`, `button.ts` | Colores, tamaños y estados | 5 |
| `SiteHeader`, `SidebarNav`, `SiteFooter`, `layout.tsx` | Nueva estructura | 5 |
| `SearchBar`, `FilterPanel` | Un solo campo visible; conservar sugerencias y filtros en la dirección | 5 y 7 |
| `SectionCard`, `CategoryCard` | Accesos compactos | 6 |
| `ProductCard`, `ProductRow`, `ProductGrid` | Fila de chollo, tarjeta compacta y fila de móvil | 7 y 8 |
| `PriceDisplay` | Solo aspecto; mismas reglas de verificación | 7 |

## Límites

- El dibujo de escritorio no sustituye al de móvil: en la web, cada ancho mostrará la versión que le corresponde.
- La crema facial aparece sin «a buen precio», como se propuso en el paso 3. El dato real no se ha tocado.
- Sin fotos autorizadas, los productos siguen representados por iconos.

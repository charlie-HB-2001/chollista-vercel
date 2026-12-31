# Sistema visual y componentes

## Estilos

Todo sale de `src/app/globals.css`. Los componentes usan estos nombres, no colores ni tamaños sueltos.

| Grupo | Clases |
|---|---|
| Superficies | `bg-canvas` (fondo), `bg-panel` (panel y tarjetas), `bg-subtle`, `bg-hover`, `bg-active` (sección actual) |
| Bordes | `border-line`, `border-line-strong` (al pasar el ratón), `border-line-field` (buscadores y menús) |
| Texto | `text-ink`, `text-ink-soft`, `text-muted` |
| Acento | `accent`, `accent-strong`, `accent-soft`, `accent-softer` |
| Estados | `positive` y `positive-soft` (verificado), `warning` y `warning-soft` (avisos), `danger` y `danger-soft` (caducado o fallo) |
| Categorías | Un tono por grupo (`tecnologia`, `hogar`, `cocina`, `belleza`, `cuidado`, `familia`, con `-soft`). Se usan mediante `groupTone` y `categoryTone` (`category-icon.tsx`), solo en iconos y accesos |
| Tamaños de texto | `text-caption`, `text-body`, `text-heading`, `text-display` (ver «Letra») |
| Radios | `rounded-control` (botones), `rounded-field` (buscadores e iconos), `rounded-card` (tarjetas), `rounded-panel` (panel principal), `rounded-full` (filtros) |
| Sombras | `shadow-xs`, `shadow-hover`, `shadow-pop` (menús y paneles) |
| Cuadrícula | `product-grid`: el número de columnas depende del ancho disponible |

El verde solo se usa para precios y descuentos verificados.

### Letra

Una sola familia, Inter, con cuatro tamaños y tres grosores: 400, 500 y 600. Lo comprueba `tests/type-scale.test.ts`. Lo secundario se distingue con color (`text-ink-soft`, `text-muted`), no con otro tamaño.

| Clase | Tamaño | Para qué |
|---|---|---|
| `text-display` | 48 px, 40 en móvil | El título de la portada y el número principal, como mucho uno por pantalla (`MainNumber`). El número va en grosor medio y con las cifras algo más juntas |
| `text-heading` | 24 px | Títulos de página y de sección, precio en los listados y lo que acompaña al número principal, en gris |
| `text-body` | 17 px | Textos, valores, botones, menús y nombres de producto |
| `text-caption` | 13 px | Notas: fechas, marca, estado, avisos, recuentos del menú y opciones con icono |

Llevan número principal la ficha de un chollo cuando se puede enseñar su precio, la de un favorito con precio comprobado y las calculadoras de consumo y potencia y el detector. Sin precio, la ficha enseña los días del chollo a 24 px (`DealDays`), porque Carlos los vio demasiado grandes. Las demás pantallas no tienen, y los recuentos de la portada van en `text-body` a propósito.

Las cifras que cambian o se comparan llevan `tabular`, para que ocupen todas lo mismo. No se pone en toda la web porque en Inter también ensancha los guiones.

El panel (`/admin`) usa `escala-compacta`; `text-label`, `text-base` y `text-title` son solo suyos.

### Espacios

Todo va en una cuadrícula de 8 puntos: márgenes, rellenos, separaciones y altos son múltiplos de 8. Lo comprueba `tests/spacing.test.ts`.

| Medida | Dónde |
|---|---|
| 4 px | Solo detalles: entre un título y su línea de apoyo, dentro de una etiqueta |
| 8 px | Entre un icono y su texto, entre botones que van juntos |
| 16 px | Entre elementos relacionados: tarjetas de un listado, imagen y texto, relleno de una tarjeta |
| 24 px | Margen lateral de la página y separación entre secciones |

- **Filas:** todas las de un listado miden lo mismo que la más alta (`filas-iguales`). La línea que las separa (`filas`) no suma alto.
- **Ancho:** los recuadros, las tablas, las herramientas y las filas de productos llegan hasta el borde derecho, como los listados. Solo los párrafos y las listas de texto se quedan en `max-w-3xl` (768 px), para que las líneas no sean demasiado largas.
- **Tarjetas con borde:** usan `relleno-4` o `relleno-6`, que descuentan el píxel del borde.
- **Alturas de línea:** 20 px en `caption`, 24 en `body`, 32 en `heading` y 40 o 48 en `display`.
- **Borde izquierdo:** el título, la descripción y los bloques empiezan en la misma línea. El icono de `PageHeader` va en la línea del título, no en una columna aparte.
- **Botones:** «Ver en Amazon» va siempre relleno (`primary`, con el degradado de `boton-principal`, igual en la portada y en el resto), los accesos a una sección en azul suave (`soft`) y el resto con borde (`outline`).

## Componentes

Están en `src/components`.

| Componente | Archivo | Uso |
|---|---|---|
| `SiteHeader` | `site-header.tsx` | Cabecera, menú desplegable y barra inferior del móvil. Decide qué buscador se ve |
| `SidebarNav`, `SidebarFooter` | `sidebar.tsx` | Menú lateral en escritorio y contenido del menú desplegable |
| `SiteFooter` | `site-footer.tsx` | Pie con enlaces informativos y aviso de afiliado |
| `SearchField` | `search-field.tsx` | Aspecto del campo de búsqueda. Lo usan los dos buscadores |
| `SearchBar` | `search-bar.tsx` | Buscador de toda la web, con sugerencias (`/` o Ctrl/⌘+K) |
| `SectionSearch` | `section-search.tsx` | Buscador de Chollos, de Favoritos o de una categoría: filtra el listado de la página |
| `FilterPanel`, `FilterChip`, `filterMenu` | `filter-panel.tsx` | Categorías (opcional), recuento, vista y menús. En móvil los menús van en un panel, salvo que solo haya uno |
| `CategoryExplorer` | `category-explorer.tsx` | Listado de una página de categoría: chollos primero y favoritos después |
| `Hero`, `ProductWidget`, `CouponWidget` | `hero/` | Portada en forma de tablero: titular, buscador, interruptor y cuatro tarjetas de cristal. El movimiento está en `use-parallax.ts` y los estilos (`tablero-*`, `neu-*`), en `globals.css` |
| `SectionCard` | `section-card.tsx` | Acceso a Chollos o a Favoritos en la portada, con su recuento |
| `CategoryCard` | `category-card.tsx` | Acceso a una categoría, con su tono y su recuento |
| `ProductGrid` | `product-grid.tsx` | Listado en cuadrícula o en lista |
| `ProductCard`, `ProductRow` | `product-card.tsx` | Un producto. Tarjeta o fila, y siempre fila en móvil. En todos, la categoría y la marca van encima del nombre y el icono mide 48 px (64 en las filas de ordenador) |
| `SaveButton`, `SavedList` | `save-button.tsx`, `saved-list.tsx` | Marcador para guardar un producto y lista de `/guardados`. Los datos están en `src/lib/saved.ts` |
| `ProductMedia`, `ProductIcon` | `product-media.tsx`, `product-icon.tsx` | Foto autorizada o, si no la hay o no carga, icono del tipo de producto. El marco no cambia de tamaño |
| `PriceDisplay`, `PriceStatusBadge`, `DealBadge` | `price-display.tsx` | Precio, estado y fecha de comprobación. Lo que no se ha comprobado no lleva etiqueta |
| `MainNumber` | `main-number.tsx` | Número principal: la cifra grande y su unidad pequeña y gris |
| `DealDays` | `deal-days.tsx` | En la ficha de un chollo sin precio: los días que le quedan o los que lleva publicado |
| `DealEnding` | `deal-ending.tsx` | Cuándo termina un chollo: la fecha, «Termina hoy», «Termina mañana» u «Oferta terminada». Sin fecha no se muestra |
| `FavoritePrice`, `OfferHint` | `favorite-extras.tsx` | En Favoritos: precio vigente y aviso «También en Chollos» |
| `ShareButton` | `share-button.tsx` | Abre el menú de compartir del móvil o, si no lo hay, ofrece WhatsApp, Telegram y copiar. Nunca comparte el enlace de afiliado |
| `SharedList` | `shared-list.tsx` | Lista de `/lista` que alguien ha compartido desde Guardados |
| `EmptyState`, `ErrorState` | `states.tsx` | Sin resultados y error |
| `Suggestions`, `PathSuggestions` | `suggestions.tsx` | Por dónde seguir si una búsqueda no da nada o la página no existe: productos y guías parecidos o, si no hay, las categorías |
| `PageHeader`, `HeaderIcon`, `SectionTitle` | `page-header.tsx` | Títulos de página y de sección. Todos los de página llevan icono con una sombra pequeña (`shadow-icono`); la portada y las fichas, no |
| `Breadcrumbs`, `BreadcrumbData` | `breadcrumbs.tsx` | Ruta de la página, visible y en datos estructurados. `BreadcrumbData` solo añade los datos |
| `AdSlot` | `ad-slot.tsx` | Hueco de anuncios de la portada y las guías (`PUBLICIDAD.md`). Nunca junto a productos |
| `GuideList` | `guide-list.tsx` | Tarjetas de guías. Con `compact`, sin resumen. Su aspecto, el de las herramientas y el de `AmazonPages` sale de `access-card.ts`: tres columnas, icono de 40 px y sin flecha |
| `Disclosure` | `disclosure.tsx` | Apartado cerrado que se abre al pulsarlo. Lo usan las herramientas |
| `GuideBlocks`, `GuideText` | `guide-blocks.tsx` | Texto de una guía: párrafos, listas, pasos, avisos y tablas |
| `ProductProfile` | `product-profile.tsx` | En la ficha: datos del fabricante, para quién encaja y qué tener en cuenta |
| `SourceList` | `source-list.tsx` | Fuentes de una guía o de una ficha |
| `GuideProducts` | `guide-products.tsx` | Productos del catálogo relacionados con una guía |
| `ToolList`, `ToolIcon` | `tool-list.tsx` | Botones de `/herramientas` |
| `DropshippingTool`, `ConsumptionTool`, `PowerTool`, `PacksTool`, `SecretSantaTool` | `tools/` | Las herramientas. Las cuentas, en `src/lib/calculators.ts`; el sorteo, en `src/lib/secret-santa.ts`; los textos y sus fuentes, en `src/data/tools.ts` (`HERRAMIENTAS.md`) |
| `Modal` | `modal.tsx` | Panel modal con el foco controlado por el navegador |
| `buttonClass`, `iconButtonClass`, `chipClass` | `button.ts` | Aspecto de los botones. `chipClass` es el de las categorías: siempre redondeado y con icono |

`ProductCard` recibe un `ProductListing` (`src/lib/listing.ts`). Se obtiene con `dealListing` o `favoriteListing`.

El panel (`/admin`) usa los mismos colores, textos y botones, con sus propias piezas en `src/components/admin`: `form.tsx` (formularios y botones de acción), `ui.tsx` (listas, estados, filtros) y `history.tsx` (auditoría). Los nombres de los estados están en `src/lib/admin/labels.ts`.

## Reglas

- **Un solo buscador por pantalla:** en `/chollos`, `/favoritos` y `/categoria/…`, el de la cabecera escribe `q` en la dirección y el listado la lee de ahí. Al quitar la etiqueta («En Chollos», «En Cocina»…) se busca en toda la web.
- **Búsqueda (`src/lib/search.ts`):** ignora tildes, plurales y palabras de relleno, conoce unos pocos sinónimos (`SYNONYMS`) y perdona erratas. Solo busca parecidos si una palabra no aparece en ningún producto, y entonces lo dice con `ApproximateNote`.
- **Guías en el buscador de toda la web:** salen debajo de los productos, hasta tres, y solo si lo escrito aparece en su título o su resumen. «Ideas para Reyes» sale con ellas al buscar regalos; sus palabras están en `src/lib/search-index.ts`.
- **Un solo panel:** `layout.tsx` pone el contenido sobre un panel blanco. Los bloques de página no añaden otro panel alrededor.
- **Menús con una sola opción:** se muestran como texto, porque no filtran nada.
- **Altura de controles:** 48 px en móvil y 40 px desde 768 px. El buscador mide 48 px siempre y el botón principal de la ficha, 56 px.
- **Vista inicial:** cuadrícula en todos los listados de productos, también en la portada y en Guardados. En móvil no hay selector de vista: siempre son filas.
- **Chollos sin comprobar:** no llevan etiqueta ni aviso, ni en los listados ni en la ficha, por decisión del propietario. No se enseña su precio, y la ficha dice cuándo se publicó y si se conoce su fecha de fin. No se les pone fecha de fin si no se conoce.
- **Ficha de producto (`/producto/[slug]`):** sus datos salen de `src/lib/product-detail.ts`. Sigue disponible cuando caduca la oferta. Las características son las de la publicación del chollo; si no hay, no se inventan. Los relacionados son de la misma categoría, con la misma marca primero.
- **Fichas y buscadores:** solo se ofrecen a Google y salen en el mapa del sitio las que tienen datos del fabricante (`src/data/product-profiles.ts`). Las demás llevan `noindex`, porque son demasiado breves.
- **Guías (`/guias`):** se escriben según [GUIAS.md](GUIAS.md). La ficha enseña las guías que citan ese producto y la categoría, las suyas.
- **Tarjetas:** el nombre enlaza a la ficha y su zona ocupa toda la tarjeta. Cualquier otro enlace o botón necesita `relative` para quedar por encima.
- **Precio anterior y descuento:** solo aparecen si se comprobaron en Amazon hace menos de 24 horas. Lo decide `PriceDisplay`.
- **Fotos:** en cuanto un producto del listado tiene `image`, las tarjetas de ese listado pasan al marco de foto 4:3. La foto se ve completa, sin recortar ni deformar.
- **Iconos de producto:** son orientativos. Los productos nuevos usan el de su categoría hasta que se añadan a `product-icon.tsx`.
- **Al compartir un enlace:** las fichas y las guías generan su imagen (`src/lib/social-image.tsx`) y el resto usa `src/app/opengraph-image.png`. Las páginas con `openGraph` propio tienen que crearlo con `openGraph()` de `src/lib/site.ts`, porque Next.js no lo combina con el general.
- **Pantalla de inicio del móvil:** `src/app/manifest.ts`. Sus iconos están en `public/iconos`.
- **Logotipo:** `public/logo.svg` es el original vectorial y lo usa la cabecera (`logo.tsx`). `public/logo-mark.png` es el mismo símbolo para las imágenes de compartir y los datos para buscadores. Si cambia, hay que rehacer también `icon.png`, `apple-icon.png` y `opengraph-image.png` de `src/app`, y `public/iconos`.
- **Tamaños de pantalla:** menú lateral desde 1024 px, secciones en la cabecera entre 768 y 1023 px y barra inferior por debajo.
- **Filtros de precio y descuento, y sus órdenes:** solo aparecen si algún chollo tiene ese dato comprobado en Amazon hace menos de 24 horas. Lo decide `filterAvailability` (`src/lib/deal-filters.ts`).
- **Filtros de Chollos en la dirección:** `q`, `categoria`, `orden`, `precio`, `descuento` y `estado`. Los valores desconocidos o sin datos detrás se ignoran.
- **Filtros de Favoritos en la dirección:** `q`, `categoria` y `orden` (`name` o `recent`). «Incorporación reciente» solo aparece si los favoritos tienen fechas distintas.
- **Recuentos por categoría:** salen siempre de `countByGroup` (`src/lib/category-counts.ts`). Cuenta productos: uno que esté en Favoritos y en Chollos suma una vez.
- **Listas compartidas (`/lista`):** los productos van detrás de `#` en el enlace (`src/lib/shared-list.ts`), que el navegador no envía al servidor. Por eso la vista previa es igual para todas.
- **Guardados:** la lista solo existe en el navegador de quien la hace; el servidor no la conoce, así que `useSaved` devuelve `null` hasta que carga la página. En móvil, las filas cortas de Favoritos no llevan marcador por falta de sitio: se guarda desde la ficha.
- **Favoritos no es un listado de ofertas:** nunca muestra precio anterior ni descuento. El precio y «También en Chollos» solo aparecen con datos de Amazon de menos de 24 horas.
- **Tablero de la portada:** solo usa los colores del logotipo (`logo`, `logo-azul`, `logo-azul-2`), sus mezclas (`logo-medio`, `logo-suave`) y blanco. `heroWidgets` (`src/lib/hero.ts`) elige qué enseña cada tarjeta y su etiqueta depende del dato: «Mínimo histórico», «Cupón exclusivo» y «Top votado» solo salen si están rellenos en `src/data/hero.ts`; si no, «Bajada de precio» o «Nuevo chollo», los cupones de Amazon y un favorito destacado. «Chollo flash» exige fecha de fin o rebaja comprobada; si no, también «Nuevo chollo». El gráfico une el precio anterior y el actual: no es un historial, que Amazon no permite.
- **Movimiento del tablero:** solo se anima `transform`. Con el ratón desde 1024 px y con el desplazamiento por debajo; nada con «reducir movimiento» ni fuera de la pantalla.
- **Buscador en la portada:** desde 768 px está en el tablero y no en la cabecera, que enseña en su lugar las secciones.
- **Portada:** `getHomeSelection` (`src/lib/repository.ts`) elige hasta 3 chollos y 4 favoritos de categorías distintas, sin repetir productos. El título «Últimos chollos verificados» solo aparece si lo están; si no hay ninguno, se titula «Últimos chollos».
- **Listados largos:** Chollos muestra 24 ofertas y añade otras 24 con «Mostrar más».

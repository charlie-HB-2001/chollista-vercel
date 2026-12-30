# Sistema visual y componentes

## Estilos

Todo sale de `src/app/globals.css`. Los componentes usan estos nombres, no colores ni tamaños sueltos.

| Grupo | Clases |
|---|---|
| Superficies | `bg-canvas` (fondo), `bg-panel` (panel y tarjetas), `bg-subtle`, `bg-hover`, `bg-active` (sección actual) |
| Bordes | `border-line`, `border-line-strong` (al pasar el ratón), `border-line-field` (buscadores y menús) |
| Texto | `text-ink`, `text-ink-soft`, `text-muted` |
| Acento | `accent`, `accent-strong`, `accent-soft`, `accent-softer` |
| Estados | `positive` y `positive-soft` (verificado), `warning` y `warning-soft` (sin verificar), `danger` y `danger-soft` (caducado o fallo) |
| Tamaños de texto | `text-caption`, `text-label`, `text-body`, `text-heading`, `text-title`, `text-display` y `text-figure` (el dato principal) |
| Radios | `rounded-control` (botones), `rounded-field` (buscadores e iconos), `rounded-card` (tarjetas), `rounded-panel` (panel principal), `rounded-full` (filtros) |
| Sombras | `shadow-xs`, `shadow-hover`, `shadow-pop` (menús y paneles) |
| Cuadrícula | `product-grid`: el número de columnas depende del ancho disponible |

Solo hay blanco, negro y grises. Los estados los distinguen el icono y el texto. El panel (`/admin`) recupera el color de los avisos y los fallos con `estados-con-color`. El logotipo se ve en gris en la cabecera (`grayscale` en `logo.tsx`), pero sus archivos no cambian.

## Jerarquía

Cada pantalla responde primero a una pregunta, arriba a la izquierda y con lo más grande que hay en ella (`BigFigure`):

| Pantalla | Pregunta | Dato principal |
|---|---|---|
| Portada, Chollos, Favoritos y categorías | ¿Cuántos hay? | El recuento |
| Ficha | ¿Cuánto cuesta? | El precio, si se puede enseñar. Si es un chollo sin precio, los días que le quedan o, si no se sabe cuándo termina, los que lleva publicado. Si no hay ninguno de los dos, el nombre |

Debajo va una línea que dice si conviene fiarse y, si hay datos, una barra (`ProgressBar`): en la ficha, de la publicación al final de la oferta; en la portada, cuántos precios se han comprobado en 24 horas. Sin fecha de fin no hay barra en la ficha. Todo lo demás va en `InfoList`.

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
| `UnverifiedNote` | `unverified-note.tsx` | Explica «Sin verificar» encima de los chollos sin comprobar |
| `BigFigure`, `ProgressBar` | `main-figure.tsx` | El dato principal de la pantalla y su barra |
| `InfoList`, `InfoRow` | `info-list.tsx` | Lista simple: icono de línea, nombre a la izquierda y valor a la derecha |
| `ProductAnswer`, `PriceRows` | `product-answer.tsx` | En la ficha: dato principal, y filas del precio en la lista |
| `ProductGrid` | `product-grid.tsx` | Listado en cuadrícula o en lista |
| `ProductCard`, `ProductRow` | `product-card.tsx` | Un producto. El chollo es una fila ancha o una tarjeta; el favorito, una tarjeta compacta o una fila, y siempre fila corta en móvil |
| `SaveButton`, `SavedList` | `save-button.tsx`, `saved-list.tsx` | Marcador para guardar un producto y lista de `/guardados`. Los datos están en `src/lib/saved.ts` |
| `ProductMedia`, `ProductIcon` | `product-media.tsx`, `product-icon.tsx` | Foto autorizada o, si no la hay o no carga, icono del tipo de producto. El marco no cambia de tamaño |
| `PriceDisplay`, `PriceStatusBadge`, `DealBadge` | `price-display.tsx` | Precio, estado y fecha de comprobación. Sin precio se muestra solo el estado |
| `DealEnding` | `deal-ending.tsx` | Cuándo termina un chollo: la fecha, «Termina hoy», «Termina mañana» u «Oferta terminada». Sin fecha no se muestra |
| `FavoritePrice`, `OfferHint` | `favorite-extras.tsx` | En Favoritos: precio vigente y aviso «También en Chollos» |
| `ShareButton` | `share-button.tsx` | Abre el menú de compartir del móvil o, si no lo hay, ofrece WhatsApp, Telegram y copiar. Nunca comparte el enlace de afiliado |
| `SharedList` | `shared-list.tsx` | Lista de `/lista` que alguien ha compartido desde Guardados |
| `EmptyState`, `ErrorState` | `states.tsx` | Sin resultados y error |
| `Suggestions`, `PathSuggestions` | `suggestions.tsx` | Por dónde seguir si una búsqueda no da nada o la página no existe: productos y guías parecidos o, si no hay, las categorías |
| `PageHeader`, `SectionTitle` | `page-header.tsx` | Títulos de página y de sección |
| `Breadcrumbs`, `BreadcrumbData` | `breadcrumbs.tsx` | Ruta de la página, visible y en datos estructurados. `BreadcrumbData` solo añade los datos |
| `AdSlot` | `ad-slot.tsx` | Hueco de anuncios de la portada y las guías (`PUBLICIDAD.md`). Nunca junto a productos |
| `GuideList` | `guide-list.tsx` | Filas de guías. Con `compact`, sin resumen |
| `Disclosure` | `disclosure.tsx` | Apartado cerrado que se abre al pulsarlo. Lo usan las herramientas |
| `GuideBlocks`, `GuideText` | `guide-blocks.tsx` | Texto de una guía: párrafos, listas, pasos, avisos y tablas |
| `ProductProfile` | `product-profile.tsx` | En la ficha: datos del fabricante, para quién encaja y qué tener en cuenta |
| `SourceList` | `source-list.tsx` | Fuentes de una guía o de una ficha |
| `GuideProducts` | `guide-products.tsx` | Productos del catálogo relacionados con una guía |
| `ToolList`, `ToolIcon` | `tool-list.tsx` | Filas de `/herramientas` |
| `DropshippingTool`, `ConsumptionTool`, `PowerTool`, `PacksTool`, `SecretSantaTool` | `tools/` | Las herramientas. Las cuentas, en `src/lib/calculators.ts`; el sorteo, en `src/lib/secret-santa.ts`; los textos y sus fuentes, en `src/data/tools.ts` (`HERRAMIENTAS.md`) |
| `Modal` | `modal.tsx` | Panel modal con el foco controlado por el navegador |
| `buttonClass`, `iconButtonClass` | `button.ts` | Aspecto de los botones |

`ProductCard` recibe un `ProductListing` (`src/lib/listing.ts`). Se obtiene con `dealListing` o `favoriteListing`.

El panel (`/admin`) usa los mismos colores, textos y botones, con sus propias piezas en `src/components/admin`: `form.tsx` (formularios y botones de acción), `ui.tsx` (listas, estados, filtros) y `history.tsx` (auditoría). Los nombres de los estados están en `src/lib/admin/labels.ts`.

## Reglas

- **Un solo buscador por pantalla:** en `/chollos`, `/favoritos` y `/categoria/…`, el de la cabecera escribe `q` en la dirección y el listado la lee de ahí. Al quitar la etiqueta («En Chollos», «En Cocina»…) se busca en toda la web.
- **Búsqueda (`src/lib/search.ts`):** ignora tildes, plurales y palabras de relleno, conoce unos pocos sinónimos (`SYNONYMS`) y perdona erratas. Solo busca parecidos si una palabra no aparece en ningún producto, y entonces lo dice con `ApproximateNote`.
- **Guías en el buscador de toda la web:** salen debajo de los productos, hasta tres, y solo si lo escrito aparece en su título o su resumen. «Ideas para Reyes» sale con ellas al buscar regalos; sus palabras están en `src/lib/search-index.ts`.
- **Un solo panel:** `layout.tsx` pone el contenido sobre un panel blanco. Los bloques de página no añaden otro panel alrededor.
- **Menús con una sola opción:** se muestran como texto, porque no filtran nada.
- **Altura de controles:** 44 px en móvil; 36 a 48 px desde 768 px.
- **Vista inicial:** lista en Chollos, Favoritos y categorías. En móvil no hay selector de vista.
- **Chollos sin comprobar:** llevan «Sin verificar» y la nota de `UnverifiedNote`. No se les pone fecha de fin si no se conoce.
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
- **Portada:** `getHomeSelection` (`src/lib/repository.ts`) elige hasta 3 chollos y 4 favoritos de categorías distintas, sin repetir productos. El título «Últimos chollos verificados» solo aparece si lo están; si no hay ninguno, se titula «Últimos chollos».
- **Listados largos:** Chollos muestra 24 ofertas y añade otras 24 con «Mostrar más».

# Sistema visual y componentes

## Estilos

Todo sale de `src/app/globals.css`. Los componentes usan estos nombres, no colores ni tamaños sueltos.

| Grupo | Clases |
|---|---|
| Superficies | `bg-canvas` (fondo), `bg-panel` (tarjetas), `bg-subtle`, `bg-field` (campos), `bg-hover` |
| Bordes | `border-line`, `border-line-strong` (al pasar el ratón) |
| Texto | `text-ink`, `text-ink-soft`, `text-muted` |
| Acento | `accent`, `accent-strong`, `accent-soft`, `accent-softer` |
| Estados | `positive` y `positive-soft` (verificado), `warning` y `warning-soft` (sin verificar) |
| Tamaños de texto | `text-caption`, `text-label`, `text-body`, `text-heading`, `text-title`, `text-display` |
| Radios | `rounded-control` (botones y campos), `rounded-card` (tarjetas), `rounded-panel` (bloques grandes) |
| Sombras | `shadow-xs`, `shadow-hover`, `shadow-pop` (menús y paneles) |
| Cuadrícula | `product-grid`: el número de columnas depende del ancho disponible |

El verde solo se usa para precios y descuentos verificados.

## Componentes

Están en `src/components`.

| Componente | Archivo | Uso |
|---|---|---|
| `SiteHeader` | `site-header.tsx` | Cabecera, menú desplegable y barra inferior del móvil |
| `SidebarNav`, `SidebarFooter` | `sidebar.tsx` | Menú lateral en escritorio y contenido del menú desplegable |
| `SiteFooter` | `site-footer.tsx` | Pie con enlaces informativos y aviso de afiliado |
| `SearchBar` | `search-bar.tsx` | Buscador de toda la web (`/` o Ctrl/⌘+K) |
| `FilterPanel`, `FilterChip`, `filterMenu` | `filter-panel.tsx` | Buscador del listado, categorías, vista y menús de orden y filtros (en móvil, dentro de un panel) |
| `SectionCard` | `section-card.tsx` | Acceso grande a Chollos o a Favoritos, en la portada |
| `CategoryCard` | `category-card.tsx` | Acceso a una categoría |
| `ProductGrid` | `product-grid.tsx` | Listado en cuadrícula o en lista |
| `ProductCard`, `ProductRow` | `product-card.tsx` | Un producto, igual para Chollos y Favoritos |
| `ProductMedia`, `ProductIcon` | `product-media.tsx`, `product-icon.tsx` | Foto autorizada o, si no la hay, icono del tipo de producto |
| `PriceDisplay`, `DealBadge` | `price-display.tsx` | Precio, estado y fecha de comprobación |
| `FavoritePrice`, `OfferHint` | `favorite-extras.tsx` | En Favoritos: precio vigente y aviso «También en Chollos» |
| `EmptyState`, `LoadingState`, `ErrorState` | `states.tsx` | Sin resultados, cargando y error |
| `PageHeader`, `SectionTitle` | `page-header.tsx` | Títulos de página y de sección |
| `Modal` | `modal.tsx` | Panel modal con el foco controlado por el navegador |
| `buttonClass`, `iconButtonClass` | `button.ts` | Aspecto de los botones |

`ProductCard` recibe un `ProductListing` (`src/lib/listing.ts`). Se obtiene con `dealListing` o `favoriteListing`.

## Reglas

- **Precio anterior y descuento:** solo aparecen si se comprobaron en Amazon hace menos de 24 horas. Lo decide `PriceDisplay`.
- **Fotos:** en cuanto un producto del listado tiene `image`, las tarjetas de ese listado pasan al marco de foto 4:3. La foto se ve completa, sin recortar ni deformar.
- **Iconos de producto:** son orientativos. Los productos nuevos usan el de su categoría hasta que se añadan a `product-icon.tsx`.
- **`LoadingState`:** todavía no lo usa ninguna página, porque todas se sirven ya generadas. Un `loading.tsx` en `/chollos` o `/favoritos` escondería el contenido hasta que cargue JavaScript.
- **Tamaños de pantalla:** menú lateral desde 1024 px, secciones en la cabecera entre 768 y 1023 px y barra inferior por debajo.
- **Filtros de precio y descuento, y sus órdenes:** solo aparecen si algún chollo tiene ese dato comprobado en Amazon hace menos de 24 horas. Lo decide `filterAvailability` (`src/lib/deal-filters.ts`).
- **Filtros de Chollos en la dirección:** `q`, `categoria`, `orden`, `precio`, `descuento` y `estado`. Los valores desconocidos o sin datos detrás se ignoran.
- **Filtros de Favoritos en la dirección:** `q`, `categoria` y `orden` (`name` o `recent`). «Incorporación reciente» solo aparece si los favoritos tienen fechas distintas.
- **Recuentos por categoría:** salen siempre de `countByGroup` (`src/lib/category-counts.ts`). Cuenta productos: uno que esté en Favoritos y en Chollos suma una vez.
- **Favoritos no es un listado de ofertas:** nunca muestra precio anterior ni descuento. El precio y «También en Chollos» solo aparecen con datos de Amazon de menos de 24 horas.
- **Portada:** `getHomeSelection` (`src/lib/repository.ts`) elige hasta 3 chollos y 4 favoritos de categorías distintas, sin repetir productos. El título «Últimos chollos verificados» solo aparece si lo están; si no hay ninguno, se titula «Últimos chollos».
- **Listados largos:** Chollos muestra 24 ofertas y añade otras 24 con «Mostrar más».

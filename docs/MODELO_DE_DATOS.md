# Modelo de datos

Los tipos están en `src/lib/types.ts` y los validadores en `src/lib/catalog/validators.ts`. `supabase/migrations` contiene el esquema equivalente, probado en local y sin aplicar en ningún proyecto real. La correspondencia entre los dos está en [SUPABASE.md](SUPABASE.md).

| Archivo | Contenido | Cómo se cambia |
|---|---|---|
| `src/data/products.json` | Una ficha por producto | Importación o edición manual |
| `src/data/prices.json` | Historial de precios observados | Importación o edición manual |
| `src/data/favorites.ts` | Qué productos salen en Favoritos | A mano |
| `src/data/deals.ts` | Qué productos salen en Chollos y con qué texto | A mano |

## Producto

| Campo | Significado |
|---|---|
| `id`, `slug` | Identificadores internos y únicos |
| `asin` | Código de Amazon, o `null` si no se conoce |
| `name`, `brand`, `description`, `keywords` | Textos propios |
| `categoryId`, `subcategory` | Categoría obligatoria y subcategoría opcional |
| `image` | Imagen con su procedencia (`sitestripe`, `own` o `brand`), o `null` |
| `status` | `active` es el único estado que se muestra. Los demás: `pending_review`, `unavailable`, `archived` y `rejected` |
| `linkStatus` | `pending_review` (sin botón de Amazon), `resolved` (ASIN identificado, falta comprobar el título) o `verified` |
| `source` | De dónde salió la ficha y, si se conoce, la URL original sin parámetros |
| `verification` | Cómo y cuándo se comprobó el ASIN |
| `createdAt`, `updatedAt` | Fechas de alta y de último cambio. Las iniciales proceden del historial de Git |

La URL canónica (`https://www.amazon.es/dp/ASIN`) y el enlace de afiliado no se guardan. `src/lib/amazon.ts` los construye desde el ASIN con el ID propio, así no pueden contradecirse ni arrastrar el código de otra persona.

`source`, `verification`, las fechas y las notas internas no se envían al navegador.

## Favoritos y Chollos

Son dos publicaciones independientes de la misma ficha, unidas por `productId`. No hay dos fichas para un mismo ASIN: lo comprueban los validadores.

- **Retirar un chollo** (cambiar su `status`) no quita el producto de Favoritos.
- **Archivar un favorito:** en `details`, dentro de `favorites.ts`, añade `"p-producto": { status: "archived" }`. La ficha, los chollos y el historial de precios no cambian.
- **Añadir un favorito:** pon su `id` en la lista y, en `details`, su fecha: `"p-producto": { publishedAt: "2026-12-22T09:00:00+01:00" }`. Con fechas distintas aparece el orden «Incorporación reciente».

## Precios

Cada precio visto es un registro nuevo en `prices.json`; no se corrigen los anteriores. Guarda precio, moneda, fecha en que se vio, fuente, fecha de verificación y, solo si la fuente lo indica, el precio anterior. Un chollo usa el registro más reciente que lleve su `dealId`.

- El descuento no se guarda. Se calcula solo si el precio está verificado y hay precio anterior.
- Los precios de la API de Amazon no entran en el historial. Las [normas de Amazon Afiliados](https://afiliados.amazon.es/help/operating/policies) limitan su conservación a 24 horas y prohíben ofrecer seguimiento de precios. Por eso el historial es interno y la web no lo muestra.
- Mientras los enlaces lleven el ID de afiliado, la web solo enseña precios obtenidos de la API.

## Productos de otras tiendas

Un producto de AliExpress o de Awin no tiene ASIN. Lleva `store` (nombre de la tienda), `store_url` (su dirección, que lo identifica) y `affiliate_url` (nuestro enlace). Van las tres o ninguna, y la base de datos solo admite enlaces de esos dos programas. En la web es `Product.offer`.

## Estados de un chollo

| Estado | Valor de `status` |
|---|---|
| Pendiente | `pending` |
| Pendiente de revisión | `pending_review` |
| Publicado | `published` |
| Caducado | `expired`, o `validUntil` ya pasado |
| Retirado | `unavailable` (sin stock) o `rejected` (decisión propia) |

`validUntil` se rellena solo con una fecha de fin confirmada, con hora y zona horaria. El chollo deja de mostrarse como mucho una hora después.

## Marcar un producto como comprobado

Abre su ficha en Amazon. Si el título coincide, cambia en `products.json`:

```json
"linkStatus": "verified",
"verification": { "method": "manual", "checkedAt": "2026-12-22", "reference": "Título comprobado en amazon.es" }
```

Actualiza también `updatedAt` y ejecuta `npm test` y `npm run catalog:report`.

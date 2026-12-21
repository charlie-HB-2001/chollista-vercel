# Chollista

Web de favoritos y chollos de Amazon España. Next.js (App Router) + TypeScript + Tailwind CSS.

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Inicio: accesos rápidos, categorías, últimos chollos y favoritos destacados |
| `/favoritos` | Catálogo de 43 productos con buscador, categorías y vista de cuadrícula o lista. Acepta `?q=` y `?categoria=` |
| `/chollos` | Chollos con buscador, categorías, precio, descuento, orden y vista de cuadrícula o lista. Acepta `?q=` y `?categoria=` |
| `/categoria/[slug]` | Chollos y favoritos de una categoría (tecnologia, hogar, cocina, belleza, cuidado-personal, ninos-familia) |
| `/sobre-nosotros` | Quiénes somos y cómo elegimos |
| `/transparencia` | Transparencia y afiliación (cambia sola al configurar tu etiqueta de afiliado) |
| `/sitemap.xml`, `/robots.txt` | Generados automáticamente |

## Ejecutar en local

Necesitas Node.js 20.9 o superior.

```bash
npm install
npm run dev        # http://localhost:3000
```

Otros comandos: `npm run build` (compilación de producción), `npm start`, `npm test` (pruebas), `npm run lint`.

## Interfaz

Estilo de aplicación web: barra superior con buscador global (atajo `/` o Ctrl/⌘+K, resultados al instante y navegación con teclado), menú lateral de secciones y categorías, y en móvil barra inferior con cajón de categorías. «Hogar» agrupa las categorías «Limpieza y hogar» y «Básicos de casa» (ver `src/data/category-groups.ts`).

## Configuración

Copia `.env.example` como `.env.local`:

- `NEXT_PUBLIC_SITE_URL`: tu dominio (sitemap, robots, metadatos).
- `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`: tu ID de Amazon Afiliados (p. ej. `tuetiqueta-21`). Al definirlo, todos los enlaces llevan `?tag=…`, pasan a `rel="nofollow sponsored"` y la web muestra el aviso legal obligatorio de afiliado.

## Datos

Los datos viven en `src/data/` y se leen solo a través de `src/lib/repository.ts`:

- `products.ts`: ficha canónica de cada producto (un registro por producto/ASIN).
- `favorites.ts`: publicación editorial en Favoritos (sin precios).
- `deals.ts`: publicación en Chollos con precios, su origen (`source`) y fecha de verificación.
- `categories.ts`: categorías.

El mismo producto (p. ej. la Tapo C200) está una vez en `products.ts` y se publica por separado en Favoritos y en Chollos.

Un precio solo se presenta como comprobado si `pricing.verifiedAt` tiene fecha. Si no, se muestra como «precio de referencia». Las valoraciones solo se muestran si están verificadas.

### Imágenes

Las fichas muestran una composición tipográfica hasta que haya imágenes autorizadas. Para añadir una, rellena `image` en el producto con una URL de la API de Amazon o de SiteStripe (`m.media-amazon.com` ya está permitido en `next.config.ts`).

### Supabase (fase 2)

`supabase/migrations/0001_init.sql` contiene el esquema propuesto (tablas, índices y políticas RLS). Para conectarlo, sustituye las funciones de `src/lib/repository.ts` por consultas a Supabase manteniendo sus firmas.

## Estado de los enlaces

Ver [`docs/enlaces.md`](docs/enlaces.md).

## Publicar

La opción más directa es Vercel: importa el repositorio y despliega. No hace falta ninguna variable para empezar: la web usa el dominio `*.vercel.app` que asigna Vercel. Cuando conectes tu dominio, define `NEXT_PUBLIC_SITE_URL`. Después, conecta tu dominio y da de alta el sitemap en Google Search Console.

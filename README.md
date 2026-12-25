# Chollista

Web de favoritos y chollos de Amazon España. Next.js (App Router) + TypeScript + Tailwind CSS.

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Inicio: accesos a Chollos y Favoritos, categorías, últimos chollos, selección de Favoritos y transparencia |
| `/favoritos` | Catálogo estable con buscador, categorías, orden y vista de cuadrícula o lista. Acepta `?q=`, `?categoria=` y `?orden=` |
| `/chollos` | Chollos con buscador, categorías, precio, descuento, orden y vista de cuadrícula o lista. Acepta `?q=` y `?categoria=` |
| `/guardados` | Lista personal de cada visitante. Vive en su navegador (`localStorage`), sin registro |
| `/producto/[slug]` | Ficha de un producto: descripción, estado, fechas, enlace a Amazon y otros de su categoría |
| `/categoria/[slug]` | Chollos y favoritos de una categoría (tecnologia, hogar, cocina, belleza, cuidado-personal, ninos-familia) |
| `/guias`, `/guias/[slug]` | Guías de compra con sus fuentes ([cómo se escriben](docs/GUIAS.md)) |
| `/sobre-nosotros` | Quiénes somos y cómo elegimos |
| `/transparencia` | Transparencia y afiliación (cambia sola al configurar tu etiqueta de afiliado) |
| `/aviso-legal`, `/privacidad` | Titular, condiciones, datos personales y cookies |
| `/sitemap.xml`, `/robots.txt` | Generados automáticamente |

## Ejecutar en local

Necesitas Node.js 20.9 o superior.

```bash
npm install
npm run dev        # http://localhost:3000
```

Otros comandos: `npm run build` (compilación de producción), `npm start`, `npm test` (pruebas), `npm run lint`, `npm run typecheck`, `npm run check:site -- URL` (revisa una web en marcha) y `npm run test:db` (permisos de la base de datos, con un PostgreSQL local).

## Interfaz

Menú lateral en escritorio, secciones en la cabecera en tablet y barra inferior en móvil. El buscador de la cabecera (`/` o Ctrl/⌘+K) muestra resultados al instante y se maneja con teclado. «Hogar» agrupa «Limpieza y hogar» y «Básicos de casa» (ver `src/data/category-groups.ts`).

Los estilos y los componentes están documentados en [`docs/COMPONENTES.md`](docs/COMPONENTES.md).

## Configuración

Copia `.env.example` como `.env.local`:

- `NEXT_PUBLIC_SITE_URL`: tu dominio (sitemap, robots, metadatos).
- `LEGAL_OWNER_NAME`, `LEGAL_OWNER_NIF`, `LEGAL_OWNER_ADDRESS`, `LEGAL_CONTACT_EMAIL`: datos del titular en `/aviso-legal` y `/privacidad`. El apartado aparece cuando están los cuatro. Defínelos en Vercel, no en el repositorio.
- `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`: sin definir, los enlaces llevan el ID de Chollista (`chollista0b-21`). Vacía, van sin etiqueta. Con etiqueta usan `rel="nofollow sponsored"`, la web muestra los avisos de afiliado y **solo aparecen precios obtenidos de Amazon**.

## Datos

En producción, el catálogo se edita en `/admin` y la web lo lee de Supabase ([cómo](docs/SUPABASE.md#cómo-lee-la-web)). Sin sus variables, y como reserva, se usan los archivos de `src/data/`:

- `products.json`: ficha canónica de cada producto (un registro por producto/ASIN), con su fuente y su verificación.
- `prices.json`: historial interno de precios observados.
- `favorites.ts`: publicación editorial en Favoritos (sin precios).
- `deals.ts`: publicación en Chollos. Toma el precio más reciente de `prices.json`.
- `categories.ts`: categorías.

El mismo producto (p. ej. la Tapo C200) está una vez en `products.json` y se publica por separado en Favoritos y en Chollos.

| Comando | Para qué sirve |
|---|---|
| `npm run catalog:import -- archivo.csv` | Importa productos de un CSV o JSON. Sin `--aplicar` solo simula |
| `npm run catalog:restore -- copia` | Deshace una importación |
| `npm run catalog:report` | Actualiza [`docs/CALIDAD_DATOS.md`](docs/CALIDAD_DATOS.md) |

Más detalle en [`docs/MODELO_DE_DATOS.md`](docs/MODELO_DE_DATOS.md) y [`docs/IMPORTACION.md`](docs/IMPORTACION.md).

### Verificación automática

La web consulta los precios en la API oficial de Amazon para afiliados (Creators API) y los renueva cada hora con las visitas. No hay nada que comprobar a mano, y los datos de `src/data` no se modifican.

| Estado | Cuándo aparece |
|---|---|
| Precio verificado | Consultado en Amazon hace menos de 24 horas |
| Pendiente de actualizar | Consultado hace más de 24 horas. No se muestran el precio anterior ni el descuento |
| Sin precio | Hay etiqueta de afiliado y Amazon no ha dado el precio |
| Sin verificar | Solo existe el dato original, y los enlaces van sin etiqueta |

- Un chollo que Amazon da como no disponible se retira hasta que vuelva a estarlo.
- Si el título de una ficha no menciona la marca esperada, se avisa en los registros de Vercel (`[amazon] Revisar enlace`).
- Las páginas no esperan a Amazon: enseñan la última respuesta guardada y piden por detrás lo que falta, en tandas de 80 productos como máximo y a una petición por segundo. Tras la primera activación, los precios van apareciendo con las visitas.
- Si Amazon falla, se conservan los precios de menos de 12 horas y se reintenta a los 10 minutos.
- Las respuestas se guardan en la caché de Vercel (Runtime Cache), que caduca sola. Nunca en la base de datos.

Para activarla hacen falta `AMAZON_CREATORS_CREDENTIAL_ID` y `AMAZON_CREATORS_CREDENTIAL_SECRET` en Vercel. Amazon exige una cuenta de afiliado aceptada y 10 ventas en los últimos 30 días. **No se ha probado todavía con credenciales reales ni con la caché de Vercel**, solo en local y con respuestas simuladas: tras activarla, mirar los registros `[amazon]` y que aparezcan precios en Chollos.

### Imágenes

Las fichas muestran un icono del tipo de producto hasta que haya imágenes autorizadas. En `image` se guardan solo imágenes propias, de la marca con permiso o de SiteStripe. Las de la API de Amazon no se pueden guardar en los datos: su enlace solo se puede conservar 24 horas.

### Supabase

`supabase/migrations` contiene el esquema (tablas, índices y políticas RLS), aplicado en el proyecto del que leen el panel y la web. El diseño, el plan de migración y la guía para conectar un proyecto están en [`docs/SUPABASE.md`](docs/SUPABASE.md).

| Comando | Qué hace |
|---|---|
| `npm run test:db` | Prueba migraciones, permisos, carga y restauración en un PostgreSQL local |
| `npm run db:export` | Copia el catálogo y prepara el SQL para cargarlo |
| `npm run db:compare -- archivo.json` | Compara lo que hay en Supabase con la web |
| `npm run check:supabase` | Prueba los permisos del proyecto de prueba con sesiones reales |

## Seguridad y automatización

- [`docs/OPERACIONES.md`](docs/OPERACIONES.md): variables, publicación, vigilancia y copias de seguridad.
- [`docs/AUTOMATIZACION.md`](docs/AUTOMATIZACION.md): Telegram: cómo se reciben los mensajes y cómo conectarlo. n8n, solo diseño.
- [`docs/PANEL.md`](docs/PANEL.md): panel de administración (`/admin`): pantallas, permisos y primera entrada.

## Estado de los enlaces

Ver [`docs/enlaces.md`](docs/enlaces.md).

## Publicar

La opción más directa es Vercel: importa el repositorio y despliega. No hace falta ninguna variable para empezar: la web usa el dominio `*.vercel.app` que asigna Vercel. Cuando conectes tu dominio, define `NEXT_PUBLIC_SITE_URL`. Después, conecta tu dominio y da de alta el sitemap en Google Search Console.

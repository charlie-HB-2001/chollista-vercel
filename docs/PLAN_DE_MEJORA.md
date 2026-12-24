# Plan de mejora de Chollista

Auditoría del 21 de diciembre de 2026 sobre el commit `fde0f8d` (rama `main`). Solo diagnóstico: no se ha cambiado diseño, datos, enlaces ni migraciones.

## Seguimiento

**Fase 1, 21 de diciembre de 2026** (rama `fase-1-confianza`). El resto del documento describe el estado anterior a estos cambios.

| Punto | Estado |
|---|---|
| A1 | Cada precio muestra su estado, en lugar de ocultar los descuentos (decisión de Carlos). La verificación automática con la API de Amazon está programada, pero falta el acceso. Ver «Verificación automática» en el README |
| A2 | Textos reescritos. Falta confirmar el permiso de la creadora |
| A3 | Páginas `/aviso-legal` y `/privacidad` creadas. Faltan los datos del titular, que se definen en Vercel. Carlos los añadirá más adelante; hasta entonces ese apartado no se muestra |
| A4 | Activado el ID `chollista0b-21` en todos los enlaces. Los precios sin verificar dejan de mostrarse hasta tener la API |
| M3 | Las valoraciones y la referencia interna ya no llegan al navegador |
| A5 | Con la API activa se comparará el título de cada ficha con la marca. Los productos sin marca seguirán necesitando revisión |

**Catálogo y calidad de datos, 21 de diciembre de 2026.** Resuelve M2 (caducidad y estado del producto) y la parte de productos y precios de M7. A5 sigue pendiente: ningún título se ha comprobado en Amazon. Ver `docs/CALIDAD_DATOS.md`.

**Seguridad y automatización, 21 de diciembre de 2026.** Resuelve M1, M9 y las cabeceras de B7. M8 queda corregido en `0003_permisos_y_automatizacion.sql`, salvo la carga de datos y la correspondencia de identificadores; sigue sin aplicarse en Supabase. Telegram y el panel están diseñados, no conectados. Ver `docs/AUTOMATIZACION.md`, `docs/PANEL.md` y `docs/OPERACIONES.md`.

**Datos y Supabase, 22 de diciembre de 2026.** Completa M8: `0004_catalogo_consolidado.sql` añade los identificadores de la web, las reglas del catálogo y los límites del editor, y hay copia, carga y comparación. Probado en local; falta el proyecto real. Ver `docs/SUPABASE.md`.

**Panel, 22 de diciembre de 2026.** `/admin` está construido sobre un proyecto real de prueba, con segundo factor obligatorio (`0005_panel.sql`). La web pública lee de ahí lo que se edita (24 de diciembre). Ver `docs/PANEL.md`.

## 1. Resumen del estado actual

La base es sana y se puede evolucionar sin rehacerla. El proyecto instala, compila y pasa sus 18 pruebas, sin errores de JavaScript ni desbordes horizontales en las páginas revisadas.

Lo que frena el proyecto no es el código, sino el contenido:

1. Los descuentos sin verificar se presentan con el mismo énfasis que uno real.
2. Los textos afirman que usamos y recomendamos productos cuya lista procede de otra web.
3. Falta la identificación del titular y un contacto.
4. No hay etiqueta de afiliado, así que la web no genera ingresos todavía.
5. **Supabase no está conectado.** Solo existe un borrador de esquema; todo lo que se ve sale de archivos del repositorio.

| Comprobación | Resultado |
|---|---|
| `npm ci` | Correcto, 0 vulnerabilidades conocidas (`npm audit`) |
| `npm run build` | Correcto, 18 páginas generadas |
| `npm test` | 18 de 18 |
| `npm run lint` | Sin avisos |
| `npm run typecheck` | **Falla con 3 errores en un clon limpio**; pasa después de compilar (M1) |
| Navegador, en local y en la web publicada (Chrome, 360, 768, 1024 y 1440 px, 10 direcciones) | Sin errores de JavaScript ni desborde horizontal |
| Enlaces internos | 24 destinos correctos |
| Accesibilidad (axe) | Contraste insuficiente en todas las páginas y dos fallos de encabezados |
| Migración SQL | Se aplica en un PostgreSQL 16 local vacío, con `auth.uid()` simulado |

### Qué no se ha probado

- **Fichas de Amazon.** Los 45 enlaces tienen formato correcto y sus ASIN coinciden con la lista de trabajo, pero no se ha comprobado que cada ficha exista ni que su título coincida. Hay que hacerlo a mano.
- **Supabase real.** No hay proyecto conectado ni credenciales, y la migración no se ha ejecutado en Supabase.
- **Etiqueta de afiliado real.** Solo hay pruebas unitarias con una etiqueta ficticia.
- **Dispositivos físicos, Safari y Firefox**, y mediciones de rendimiento (Lighthouse).

## 2. Arquitectura y tecnologías

| Pieza | Versión o detalle |
|---|---|
| Next.js | 16.5.3, App Router, Turbopack, `cacheComponents` y `partialPrefetching` activos |
| React | 19.3.1 |
| TypeScript | 5.9.3, modo estricto |
| Tailwind CSS | 4.3.3, tema en `src/app/globals.css` |
| Iconos y fuente | `lucide-react`; Inter mediante `next/font` |
| Pruebas | Vitest 5, solo datos y filtros |
| Alojamiento | Vercel |
| Integración continua | No hay |

Flujo de datos: `src/data/*.ts` → `src/lib/repository.ts` → páginas de servidor → exploradores de cliente, que filtran en el navegador.

Variables de entorno documentadas en `.env.example`:

| Variable | Uso | Sin definir |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canónicas, sitemap y robots | Usa el dominio de producción de Vercel, o `localhost` en local |
| `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` | Añade `?tag=` y activa los avisos de afiliado | Enlaces sin etiqueta |
| Variables de Supabase | Ninguno: están comentadas y el código no las lee | Sin efecto |

No se han encontrado secretos en los archivos revisados; una búsqueda de patrones habituales de claves en el historial tampoco dio resultados.

## 3. Inventario de rutas y componentes

Todas las páginas son reales y todas usan datos estáticos. Ninguna consulta Supabase, Amazon u otra fuente externa.

| Ruta | Contenido |
|---|---|
| `/` | Accesos, categorías, 3 chollos y 8 favoritos destacados |
| `/favoritos` | 43 productos; acepta `?q=` y `?categoria=` |
| `/chollos` | 3 chollos con filtros; acepta `?q=` y `?categoria=` |
| `/categoria/[slug]` | 6 grupos: `tecnologia`, `hogar`, `cocina`, `belleza`, `cuidado-personal`, `ninos-familia` |
| `/sobre-nosotros`, `/transparencia` | Texto fijo; la segunda cambia si hay etiqueta de afiliado |
| `/sitemap.xml`, `/robots.txt` | Generados; 11 URL en el sitemap |

No existe ficha individual de producto, aunque cada producto ya tiene un `slug`.

| Componentes (`src/components`) | Función |
|---|---|
| `app-chrome`, `sidebar`, `nav-config`, `logo` | Barra superior, menú lateral, cajón y barra móvil |
| `global-search` | Buscador global con teclado |
| `deals-explorer`, `favorites-explorer`, `explorer-parts`, `url-params` | Filtros, listados y lectura de la URL |
| `deal-card`, `favorite-card`, `product-visual`, `price`, `amazon-button` | Tarjetas, imagen, precio y enlace |
| `ui`, `category-icon`, `json-ld` | Piezas comunes, iconos y datos estructurados |

## 4. Origen y formato de los datos

| Dato | Origen | Estado |
|---|---|---|
| 45 productos (`products.ts`) | Lista de `achoesgratiss.com/favoritos-amazon` y `Chollos.docx`; descripciones redactadas para la web | Un registro por ASIN |
| 43 favoritos (`favorites.ts`) | La misma lista | Sin precios |
| 3 chollos (`deals.ts`) | `Chollos.docx`, mensajes del 14 y 20 de diciembre de 2026 | Precios, descuentos y valoraciones **coinciden con el documento**, sin verificar en Amazon |
| Descuentos | Copiados del documento | Cuadran con los dos precios: 38, 42 y 59 % |
| Valoraciones | Documento | Guardadas; no se muestran |
| Imágenes | Ninguna: los 45 productos tienen `image: null` | Se muestra el icono de categoría |
| Enlaces | `https://www.amazon.es/dp/ASIN`, construidos en `src/lib/amazon.ts` | 45 en estado `resolved`, 0 en `verified` |

La Tapo C200 aparece en Favoritos y en Chollos, por eso hay 45 productos y 46 publicaciones.

## 5. Problemas encontrados

### Gravedad alta

**A1. Los descuentos sin verificar parecen reales.** `src/components/price.tsx:11-20` muestra el precio grande, el anterior tachado y el descuento en verde, igual que si estuvieran comprobados. El aviso «sin verificar» va debajo, a 11,5 px. Además, las [políticas de Amazon Afiliados](https://affiliate-program.amazon.com/help/operating/policies?redirect=false) (versión de amazon.com consultada; confirmar la de España) solo permiten mostrar precios servidos por Amazon u obtenidos por su API. *Propuesta:* mientras `verifiedAt` sea `null`, ocultar precio tachado y descuento, y decidir si se muestra el precio (sección 8).

**A2. Hay afirmaciones que los datos no respaldan.** «Productos que usamos, repetimos y recomendamos» (`favoritos/page.tsx:42`), «productos que conocemos» (`page.tsx:123`) y «seleccionadas a mano» (`chollos/page.tsx`). La selección procede de otra web y del canal de su creadora. *Propuesta:* reescribir los textos y confirmar que hay permiso para usar esa selección.

**A3. Falta identificar al titular y dar un contacto.** `/transparencia` promete una dirección «muy pronto» y no hay aviso legal ni política de privacidad. El [artículo 10 de la LSSI](https://www.supercontable.com/informacion/ley_gestion/Art.10._Ley_34-2002-_Servicios_de_la_sociedad_de_.html) exige nombre, domicilio, correo y NIF a los prestadores de servicios. Conviene confirmarlo con un asesor antes de activar la afiliación.

**A4. Los enlaces no llevan etiqueta de afiliado.** El código está preparado, pero falta tu ID y la web publicada indica que no usa ningún código. Sin él no hay comisiones.

**A5. Ningún enlace está comprobado a la vista.** Los 45 siguen en `resolved`. Empezar por los genéricos: arrancador de baterías, calefactor cerámico, cepillos para juntas y Quickstop Family.

### Gravedad media

**M1. `npm run typecheck` falla en un clon limpio.** Depende de tipos que Next.js genera al compilar. *Comprobado:* con `npx next typegen` antes de `tsc`, pasa.

**M2. Los chollos no caducan.** `repository.ts` no mira `validUntil`, y los tres chollos lo tienen a `null`. Tampoco comprueba el estado del producto en Chollos, y en Favoritos deja pasar los `unavailable`.

**M3. Datos internos llegan al navegador.** `/chollos` incluye en su HTML `sourceReference` y las valoraciones sin verificar, aunque no se vean. El explorador debería recibir solo los campos que pinta.

**M4. Contraste insuficiente.** `--color-muted` (#6b7486) sobre el fondo da 4,38:1, y el contador del menú activo 3,28:1; el mínimo AA es 4,5:1.

**M5. Navegación con teclado incompleta.** Los desplegables de filtros anulan el contorno de foco (`ui.tsx:112`). Al abrir el cajón móvil, el foco se queda en el botón. El diálogo de búsqueda no retiene el foco.

**M6. Un producto en «Otros» quedaría oculto.** Esa categoría no pertenece a ningún grupo: no saldría en el menú ni en la vista inicial de Favoritos, aunque sí en el contador. Hoy no hay ninguno.

**M7. Las pruebas impiden evolucionar los datos.** Exigen exactamente 43 favoritos y que todos los precios estén sin verificar. Fallarán con el primer producto nuevo o precio comprobado.

**M8. El esquema de Supabase necesita ajustes antes de usarse.** Comprobado en local con el rol anónimo:

- Puede leer `review_notes`, `source_reference` y productos en `pending_review`.
- Ve un favorito publicado aunque su producto esté rechazado.
- Ve chollos con `valid_until` vencido.
- `updated_at` no se actualiza solo y `admin_users` no referencia a `auth.users`.
- `owner` y `editor` tienen los mismos permisos.
- No hay script de carga ni correspondencia entre los ID actuales (texto) y los `uuid`.

Lo positivo: un anónimo no pudo insertar categorías ni leer los enlaces de afiliado.

**M9. No hay integración continua.** Nada impide publicar en Vercel un cambio con pruebas rotas. *Resuelto en el paso 12: ver [qué impide publicar un cambio con errores](OPERACIONES.md#qué-impide-publicar-un-cambio-con-errores).*

### Gravedad baja

- **B1.** Los filtros y la vista no se guardan en la URL: se pierden al recargar y no se pueden compartir.
- **B2.** Tecnología indica «9 productos», pero son 8: la Tapo C200 cuenta dos veces.
- **B3.** `/chollos` salta de `h1` a `h3`, y la página 404 no tiene `h1`.
- **B4.** Código sin uso: `getProducts`, `getFavoritesByCategory` (y `getCategories`, que solo usa esta), `nav` en `site.ts`, `dealFilterCategories`, `formatLongDate`, `formatInt` y la opción `inline` de `PriceBlock`.
- **B5.** Duplicidades: el recuento por categoría está en `layout.tsx` y `page.tsx`; los dos exploradores repiten estructura; los favoritos importan su estilo base desde `deal-card`; `docs/enlaces.md` copia a mano lo que ya está en `products.ts`.
- **B6.** Los puntos destacados de cada chollo (`highlights`) se buscan pero no se muestran.
- **B7.** No hay imagen para compartir en redes ni cabeceras de seguridad propias; Vercel solo añade HSTS.

- **B8.** En local, una categoría inexistente (`/categoria/zz1`) responde 200 en la primera petición y 404 después. En Vercel devolvió 404 desde la primera, así que hoy no afecta a la web publicada. La página 404 combina `noindex` con un `index, follow` heredado.
- **B9.** En `/chollos` y `/favoritos`, lo que se escribe en el buscador antes de que la página termine de cargar puede perderse.

No se han detectado dependencias innecesarias.

## 6. Riesgos de romper funcionalidades

| Cambio | Riesgo | Protección |
|---|---|---|
| Migrar a Supabase | Perder productos o ASIN | Conservar `src/data`, cargar en un proyecto vacío y comparar los 45 ASIN antes de cambiar la lectura |
| Hacer asíncrono `repository.ts` | Sus funciones son síncronas: afecta al layout, a las páginas y a las pruebas. La nota «manteniendo las firmas» del README no se cumplirá | Hacerlo en un cambio propio, sin tocar el diseño |
| Renombrar categorías o grupos | Romper `/categoria/...` y `?categoria=` | Mantener los slugs o añadir redirecciones |
| Cambiar los ID de chollos o favoritos | Romper anclas y la correspondencia con la base de datos | Guardar el ID actual como referencia |
| Activar la etiqueta de afiliado | Cambia los 45 enlaces a la vez | Revisar primero en una vista previa de Vercel |
| Ejecutar `0001_init.sql` dos veces | Falla porque los tipos ya existen; no borra datos | Una sola ejecución; los ajustes, en migraciones nuevas |

## 7. Plan por fases

Cada fase va en su propia rama y termina con pruebas, lint, tipos y compilación correctos.

| Fase | Trabajo | Resuelve | Se da por terminada cuando |
|---|---|---|---|
| **1. Confianza** | Presentación de precios, textos honestos, contacto y páginas legales, revisión manual de los 45 enlaces | A1, A2, A3, A5 | Ningún descuento sin verificar se muestra como real y cada enlace está `verified` o en revisión |
| **2. Red de seguridad** | Arreglar `typecheck`, adaptar pruebas, integración continua y pruebas de navegador | M1, M7, M9 | Un clon limpio pasa todo de forma automática |
| **3. Correcciones** | Caducidad, datos internos, 404, contraste, foco, «Otros», recuento, encabezados y limpieza | M2 a M6, B2 a B6, B8 | axe sin fallos graves y 404 desde la primera petición |
| **4. Afiliación** | Etiqueta propia, imágenes y precios de fuente autorizada | A4 | Un enlace real lleva la etiqueta y se ve el aviso |
| **5. Supabase** | Migración de ajustes, carga, lectura y panel | M8 | Los 45 ASIN coinciden y las políticas están probadas en Supabase |
| **6. Crecimiento** | Filtros en la URL, ficha de producto, imagen social y Telegram | B1, B7 | Según el plan maestro |

Las fases 1 y 2 pueden avanzar a la vez. La 4 depende de tu alta en Amazon Afiliados y la 5, de que exista un proyecto de Supabase.

## 8. Decisiones pendientes

1. **Precios sin verificar:** ocultarlos por completo (recomendado, es lo más seguro para la afiliación) o mostrar solo el precio de referencia, sin tachado ni descuento.
2. **Permiso** de la creadora para usar su selección y sus chollos.
3. **Datos del titular y correo** que deben publicarse.
4. **ID de Amazon Afiliados.**

## 9. Comandos

Requisitos: Node.js 20.9 o superior (probado con 22.23.5) y npm.

```bash
# Instalar
git clone https://github.com/charlie-HB-2001/Chollista.git
cd Chollista
npm ci
cp .env.example .env.local     # opcional; revisa NEXT_PUBLIC_SITE_URL antes de compilar

# Desarrollar
npm run dev                    # http://localhost:3000

# Probar
npm test
npm run lint
npx next typegen               # necesario en un clon limpio (M1)
npm run typecheck

# Construir y servir en modo producción
npm run build
npm start
```

La compilación necesita acceso a Google Fonts la primera vez, para descargar Inter.

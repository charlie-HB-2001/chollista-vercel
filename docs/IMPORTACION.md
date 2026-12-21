# Importar productos

1. Copia [`plantillas/productos.csv`](plantillas/productos.csv), borra la fila de ejemplo y rellena la tuya. En Excel, guarda como «CSV UTF-8».
2. Prueba sin guardar nada: `npm run catalog:import -- productos.csv`
3. Si el informe es correcto, guarda: `npm run catalog:import -- productos.csv --aplicar`

Cada ejecución deja un informe en `catalog-reports/`. Antes de guardar se hace una copia en `catalog-backups/`, y el propio comando indica cómo deshacer: `npm run catalog:restore -- catalog-backups/<fecha>`. Las dos carpetas se quedan en tu ordenador; no se suben a Git.

## Columnas

El JSON usa los mismos nombres, en una lista de objetos. El CSV admite coma o punto y coma.

| Columna | Obligatoria | Formato |
|---|---|---|
| `titulo`, `descripcion`, `categoria` | En productos nuevos | La categoría admite `limpieza-hogar` o «Limpieza y hogar» |
| `asin` o `url` | Una de las dos | URL completa de una ficha de amazon.es. No valen enlaces acortados |
| `fuente` | Sí | De dónde sale el dato, sin enlaces |
| `marca`, `subcategoria` | No | Texto |
| `palabras_clave` | No | Separadas por `\|` |
| `precio` | No | `24,95` o `1299,00` |
| `fecha_precio` | Si hay precio | `20/12/2026` |
| `precio_anterior` | No | Solo si lo indica la fuente |
| `moneda` | No | `EUR` |

## Resultado de cada fila

| Resultado | Qué significa |
|---|---|
| Nuevo | Se añade como pendiente de revisión. **No se muestra en la web** |
| Actualizado | Completa datos que faltaban o añade un precio |
| Sin cambios | Ya estaba todo |
| Pendiente | Falta identificar el producto, puede ser un duplicado o cambiaría un dato existente |
| Rechazado | Hay un error, un ASIN que no coincide con la URL o un producto repetido en el archivo |

Los duplicados se detectan por ASIN, también cuando solo se indica la URL. Una celda vacía nunca borra un dato. Para sustituir datos existentes por los del archivo, añade `--sobrescribir`; el ASIN no se puede cambiar.

Si la URL trae el código de afiliado de otra persona, se descarta.

## Publicar un producto importado

1. Comprueba su ficha y márcala como indica [`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md).
2. Cambia `status` a `active`.
3. Añade su `id` a `favorites.ts`, o crea el chollo en `deals.ts` y pon ese identificador en el `dealId` de su precio.

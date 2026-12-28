#!/usr/bin/env bash
# npm run test:db
# Aplica las migraciones en bases de datos temporales de un PostgreSQL local y prueba
# la estructura, los permisos y las reglas, y la carga, comparación y restauración del catálogo.
# Crea los roles anon, authenticated y chollista_automation si faltan.
set -euo pipefail
cd "$(dirname "$0")/.."

# Solo en local: nunca contra un proyecto de Supabase.
case "${PGHOST:-/}" in
  localhost | 127.0.0.1 | /*) ;;
  *) echo "PGHOST debe ser un servidor local" >&2; exit 1 ;;
esac
unset PGHOSTADDR PGSERVICE DATABASE_URL

db="chollista_test_$$"
tmp="$(mktemp -d)"
trap 'for n in permisos panel grupo tiendas corregir avisos pulsaciones resumen catalogo carga copia; do dropdb --if-exists "${db}_$n" 2>/dev/null; done; rm -rf "$tmp"' EXIT
sql() { local name="$1"; shift; psql --no-psqlrc --quiet --set ON_ERROR_STOP=1 --dbname "${db}_$name" "$@"; }
run() { sql "$1" --single-transaction --output /dev/null --file "$2"; }
create() {
  createdb "${db}_$1"
  run "$1" tests/preparar.sql
  for f in migrations/*.sql; do run "$1" "$f"; done
}

create permisos
run permisos tests/estructura.sql
run permisos tests/permisos.sql
create panel
run panel tests/panel.sql
create grupo
run grupo tests/grupo.sql
create tiendas
run tiendas tests/tiendas.sql
create corregir
run corregir tests/corregir.sql
create avisos
run avisos tests/avisos.sql
create pulsaciones
run pulsaciones tests/pulsaciones.sql
create resumen
run resumen tests/resumen.sql
create catalogo
run catalogo tests/catalogo.sql
echo "Migraciones, permisos y reglas correctos."

# Catálogo: exportar, cargar dos veces, comparar, romper, y restaurar en otra base de datos.
exported() { sql "$1" --tuples-only --no-align --file consultas/exportar.sql; }
compare() { (cd .. && npm run --silent db:compare -- "$@"); }
(cd .. && npm run --silent db:export -- "$tmp/copia")
create carga
run carga "$tmp/copia/carga.sql"
run carga "$tmp/copia/carga.sql"
exported carga > "$tmp/cargado.json"
compare "$tmp/cargado.json"
echo "Carga repetida y comparación correctas."

# Una copia de la base de datos se restaura en otra vacía y sigue siendo igual.
# Los disparadores se desactivan, como hace Supabase al restaurar, para no duplicar la auditoría.
pg_dump --data-only --schema public --disable-triggers "${db}_carga" > "$tmp/datos.sql"
create copia
run copia "$tmp/datos.sql"
exported copia > "$tmp/restaurado.json"
compare "$tmp/restaurado.json" "$tmp/cargado.json"
echo "Restauración correcta."

# La comparación detecta cambios, y una carga que choca con otros datos no guarda nada.
sql copia --command "update products set asin = 'B000000000' where app_id = 'p-tapo-c200'"
exported copia > "$tmp/cambiado.json"
if compare "$tmp/cambiado.json" > "$tmp/salida" 2>&1; then echo "La comparación no ha visto un ASIN cambiado" >&2; exit 1; fi
grep --quiet "p-tapo-c200, «asin»" "$tmp/salida"
if run copia "$tmp/copia/carga.sql" 2> "$tmp/salida"; then echo "La carga ha aceptado un ASIN distinto" >&2; exit 1; fi
grep --quiet "Productos que faltan o tienen otro ASIN.*p-tapo-c200" "$tmp/salida"
echo "Un ASIN cambiado se detecta y detiene la carga."

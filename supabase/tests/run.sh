#!/usr/bin/env bash
# npm run test:db
# Aplica las migraciones en una base de datos temporal de un PostgreSQL local y
# prueba los permisos. Crea los roles anon, authenticated y chollista_automation si faltan.
set -euo pipefail
cd "$(dirname "$0")/.."

# Solo en local: nunca contra un proyecto de Supabase.
case "${PGHOST:-/}" in
  localhost | 127.0.0.1 | /*) ;;
  *) echo "PGHOST debe ser un servidor local" >&2; exit 1 ;;
esac
unset PGHOSTADDR PGSERVICE DATABASE_URL

db="chollista_test_$$"
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
run() { psql --no-psqlrc --quiet --single-transaction --set ON_ERROR_STOP=1 --dbname "$db" --output /dev/null --file "$1"; }

run tests/preparar.sql
for f in migrations/*.sql; do run "$f"; done
run tests/permisos.sql
echo "Migraciones y permisos correctos."

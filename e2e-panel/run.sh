#!/usr/bin/env bash
# npm run test:panel
# Arranca un Supabase local vacío con Docker, carga el catálogo, compila la web contra él y prueba
# el panel y la entrada de Telegram con un navegador. No usa el proyecto real ni sus claves.
# Si las imágenes no se descargan: SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run test:panel
set -euo pipefail
cd "$(dirname "$0")/.."

# La compilación leería .env.local, que puede apuntar al proyecto real.
if [ -e .env.local ]; then echo "Aparta .env.local antes de ejecutar esta prueba" >&2; exit 1; fi

supabase() { npx --yes supabase@3.8.0 "$@"; }
tmp="$(mktemp -d)"
trap 'supabase stop --no-backup > /dev/null 2>&1; rm -rf "$tmp"' EXIT

supabase stop --no-backup > /dev/null 2>&1 || true
supabase start --exclude realtime,storage-api,imgproxy,studio,postgres-meta,edge-runtime,logflare,vector,mailpit,supavisor > /dev/null
supabase status --output env > "$tmp/env"
value() { sed -n "s/^$1=\"\{0,1\}\([^\"]*\)\"\{0,1\}$/\1/p" "$tmp/env"; }
db="$(value DB_URL)"
case "$db" in *@127.0.0.1:* | *@localhost:*) ;; *) echo "La base de datos no es local" >&2; exit 1 ;; esac

sql() { psql "$db" --no-psqlrc --quiet --set ON_ERROR_STOP=1 "$@"; }
npm run --silent db:export -- "$tmp/catalogo" > /dev/null
sql --file "$tmp/catalogo/carga.sql" > /dev/null

# Cuenta y claves inventadas, que solo existen en esta base de datos.
export PANEL_EMAIL="propietario@example.com" PANEL_PASSWORD="solo-para-pruebas-1"
curl --silent --fail --output /dev/null "$(value API_URL)/auth/v1/admin/users" \
  --header "apikey: $(value SECRET_KEY)" --header "Content-Type: application/json" \
  --data "{\"email\":\"$PANEL_EMAIL\",\"password\":\"$PANEL_PASSWORD\",\"email_confirm\":true}"
sql <<SQL
insert into public.admin_users (auth_user_id, role) select id, 'owner' from auth.users where email = '$PANEL_EMAIL';
create role chollista_web login password 'solo-para-pruebas' in role chollista_automation;
SQL

export NEXT_PUBLIC_SUPABASE_URL="$(value API_URL)" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$(value PUBLISHABLE_KEY)"
export AUTOMATION_DATABASE_URL="${db/postgres:postgres@/chollista_web:solo-para-pruebas@}"
export TELEGRAM_WEBHOOK_SECRET="clave-inventada-para-las-pruebas-0123456789"
# El bot contesta a un Telegram falso, que apunta en un archivo lo que habría enviado.
export TELEGRAM_BOT_TOKEN="123456789:clave-inventada" TELEGRAM_FALSO="$tmp/telegram.jsonl"
touch "$TELEGRAM_FALSO"
npm run build
npx playwright test --config e2e-panel/playwright.config.ts "$@"

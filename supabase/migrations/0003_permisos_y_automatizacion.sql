-- Chollista · permisos y automatización (borrador, no aplicado en ningún proyecto)
-- 1. Corrige los permisos de 0001: el público deja de ver datos internos.
-- 2. Separa los permisos de propietario y editor.
-- 3. Añade creadores, canales, mensajes recibidos, registros y auditoría.
-- No borra ni modifica datos existentes. Se prueba con «npm run test:db».

-- ───────────── Roles del panel ─────────────

alter table admin_users
  add constraint admin_users_auth_user_fk foreign key (auth_user_id) references auth.users (id) on delete cascade;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where auth_user_id = (select auth.uid()));
$$;

create function is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where auth_user_id = (select auth.uid()) and role = 'owner');
$$;

revoke execute on function is_admin(), is_owner() from public, anon;
grant execute on function is_admin(), is_owner() to authenticated;

-- ───────────── Creadores y canales ─────────────

create type source_status as enum ('pending', 'active', 'paused', 'revoked');
create type source_post_status as enum ('received', 'processing', 'pending_review', 'processed', 'ignored', 'removed', 'failed');

create table creators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_email text,                  -- dato personal: solo lo ve el propietario
  agreement_reference text,            -- dónde está guardado el permiso escrito
  can_republish_text boolean not null default false,
  can_republish_images boolean not null default false,
  created_at timestamptz not null default now()
);

create table sources (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references creators (id) on delete restrict,
  platform text not null default 'telegram' check (platform = 'telegram'),
  external_chat_id bigint not null,
  channel_name text not null default '',
  status source_status not null default 'pending',
  auto_publish boolean not null default false,
  authorized_at timestamptz,
  last_event_at timestamptz,
  created_at timestamptz not null default now(),
  unique (platform, external_chat_id),
  -- Un canal no se activa sin creador y sin fecha de autorización.
  constraint sources_active_needs_permission check (status <> 'active' or (creator_id is not null and authorized_at is not null))
);
create index sources_creator_idx on sources (creator_id);

-- Un mensaje de un canal, con su contenido más reciente.
create table source_posts (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references sources (id) on delete restrict,
  message_id bigint not null,
  revision int not null default 1,     -- sube con cada edición del contenido
  text text not null check (length(text) <= 4096),
  links text[] not null default '{}' check (cardinality(links) <= 20),
  forwarded boolean not null default false,
  status source_post_status not null default 'received',
  reasons text[] not null default '{}',
  product_id uuid references products (id) on delete set null,
  attempts int not null default 0,
  retry_at timestamptz,
  last_event_at timestamptz not null,
  last_update_id bigint not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source_id, message_id)
);
create index source_posts_queue_idx on source_posts (status, received_at);
create index source_posts_product_idx on source_posts (product_id);

-- Cada aviso recibido, tal como llegó. La clave única evita procesarlo dos veces.
create table source_events (
  id bigint generated always as identity primary key,
  update_id bigint not null,
  source_id uuid not null references sources (id) on delete restrict,
  message_id bigint not null,
  kind text not null check (kind in ('post', 'edit')),
  text text not null,
  links text[] not null default '{}',
  sent_at timestamptz not null,
  received_at timestamptz not null default now(),
  unique (update_id, source_id, message_id)
);
create index source_events_source_idx on source_events (source_id, message_id);

-- Un mensaje da lugar, como mucho, a un chollo.
alter table deals add column source_post_id uuid references source_posts (id) on delete restrict;
create unique index deals_source_post_unique on deals (source_post_id) where source_post_id is not null;

-- ───────────── Registros ─────────────

create table automation_logs (
  id bigint generated always as identity primary key,
  workflow text not null check (length(workflow) <= 80),
  status text not null check (status in ('ok', 'warning', 'error')),
  source_id uuid references sources (id) on delete set null,
  source_post_id uuid references source_posts (id) on delete set null,
  message text not null default '' check (length(message) <= 500),
  created_at timestamptz not null default now()
);
create index automation_logs_created_idx on automation_logs (created_at desc);

create table audit_log (
  id bigint generated always as identity primary key,
  actor uuid,                          -- null si el cambio no viene del panel
  action text not null,
  table_name text not null,
  record_id text not null,
  changes jsonb not null,              -- columna → [antes, después]
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on audit_log (created_at desc);

create function record_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  before_row jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  after_row jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  diff jsonb;
begin
  -- El correo de los creadores no se copia al registro.
  select coalesce(jsonb_object_agg(key, case when key = 'contact_email' then '["(oculto)", "(oculto)"]'::jsonb
                                             else jsonb_build_array(before_row -> key, after_row -> key) end), '{}')
    into diff
    from jsonb_object_keys(before_row || after_row) as key
   where before_row -> key is distinct from after_row -> key and key <> 'updated_at';
  if diff <> '{}' then
    insert into public.audit_log (actor, action, table_name, record_id, changes)
    values (auth.uid(), lower(tg_op), tg_table_name, coalesce(after_row ->> 'id', before_row ->> 'id'), diff);
  end if;
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'favorites', 'deals', 'deal_prices', 'affiliate_links', 'admin_users', 'creators', 'sources'] loop
    execute format('create trigger %I after insert or update or delete on %I for each row execute function record_audit()', t || '_audit', t);
  end loop;
end;
$$;
-- En la cola solo se auditan las decisiones de personas, no el trabajo automático.
create trigger source_posts_audit after update or delete on source_posts
  for each row when (auth.uid() is not null) execute function record_audit();

-- ───────────── Funciones de la automatización ─────────────
-- La automatización no accede a las tablas: solo puede ejecutar estas funciones,
-- y ninguna publica. Publicar es una decisión del panel.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'chollista_automation') then
    create role chollista_automation nologin noinherit;
  end if;
end;
$$;

create function log_automation(p_workflow text, p_status text, p_message text, p_source_id uuid default null, p_source_post_id uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.automation_logs (workflow, status, source_id, source_post_id, message)
  values (left(p_workflow, 80), p_status, p_source_id, p_source_post_id,
          -- Por si un error incluye el token del bot.
          left(regexp_replace(coalesce(p_message, ''), '[0-9]{6,}:[A-Za-z0-9_-]{30,}', '(token oculto)', 'g'), 500));
$$;

-- El bot entra o sale de un canal. Entrar no autoriza nada: queda pendiente.
create function record_bot_membership(p_chat_id bigint, p_channel_name text, p_is_member boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare result public.source_status;
begin
  if p_is_member then
    insert into public.sources (external_chat_id, channel_name) values (p_chat_id, left(p_channel_name, 255))
    on conflict (platform, external_chat_id) do update set channel_name = excluded.channel_name
    returning status into result;
  else
    update public.sources set status = 'revoked' where platform = 'telegram' and external_chat_id = p_chat_id
    returning status into result;
  end if;
  if result is null then return 'ignored'; end if;
  perform public.log_automation('telegram', case when p_is_member then 'ok' else 'warning' end,
    case when p_is_member then 'Bot añadido a un canal' else 'Bot retirado de un canal: fuente revocada' end,
    (select id from public.sources where platform = 'telegram' and external_chat_id = p_chat_id));
  return result::text;
end;
$$;

-- Devuelve: recorded, updated, unchanged, outdated, duplicate o unauthorized.
create function ingest_channel_post(
  p_update_id bigint, p_chat_id bigint, p_message_id bigint, p_kind text, p_sent_at timestamptz,
  p_text text, p_links text[], p_forwarded boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare
  src public.sources;
  post public.source_posts;
  new_post_id uuid;
begin
  -- El bloqueo impide que una revocación y un mensaje se crucen.
  select * into src from public.sources where platform = 'telegram' and external_chat_id = p_chat_id for update;
  if src.id is null or src.status <> 'active' then return 'unauthorized'; end if;

  insert into public.source_events (update_id, source_id, message_id, kind, text, links, sent_at)
  values (p_update_id, src.id, p_message_id, p_kind, p_text, p_links, p_sent_at)
  on conflict do nothing;
  if not found then return 'duplicate'; end if;
  update public.sources set last_event_at = now() where id = src.id;

  insert into public.source_posts (source_id, message_id, text, links, forwarded, last_event_at, last_update_id)
  values (src.id, p_message_id, p_text, p_links, p_forwarded, p_sent_at, p_update_id)
  on conflict (source_id, message_id) do nothing
  returning id into new_post_id;
  if new_post_id is not null then return 'recorded'; end if;

  select * into post from public.source_posts where source_id = src.id and message_id = p_message_id for update;
  if (p_sent_at, p_update_id) < (post.last_event_at, post.last_update_id) then return 'outdated'; end if;
  if post.text = p_text and post.links = p_links then
    update public.source_posts set last_event_at = p_sent_at, last_update_id = p_update_id where id = post.id;
    return 'unchanged';
  end if;

  update public.source_posts
     set text = p_text, links = p_links, forwarded = p_forwarded, revision = revision + 1,
         status = case when status = 'removed' then status else 'received' end,
         reasons = '{}', attempts = 0, retry_at = null, processed_at = null,
         last_event_at = p_sent_at, last_update_id = p_update_id
   where id = post.id;
  -- Si ya estaba publicado, se retira hasta que alguien revise el cambio.
  update public.deals set status = 'pending_review' where source_post_id = post.id and status = 'published';
  return 'updated';
end;
$$;

-- Reserva mensajes para analizarlos. Si el proceso se corta, se liberan a los 5 minutos.
create function claim_source_posts(p_limit int default 10)
returns table (id uuid, revision int, auto_publish boolean, text text, links text[], forwarded boolean)
language plpgsql security definer set search_path = '' as $$
begin
  update public.source_posts p set status = 'failed', reasons = '{demasiados_intentos}', processed_at = now()
   where p.attempts >= 5 and (p.status = 'received' or (p.status = 'processing' and p.retry_at <= now()));
  return query
  with picked as (
    select p.id, s.auto_publish from public.source_posts p join public.sources s on s.id = p.source_id
     where s.status = 'active' and p.status in ('received', 'processing') and (p.retry_at is null or p.retry_at <= now())
     order by p.received_at limit least(greatest(p_limit, 1), 50)
     for update of p skip locked
  )
  update public.source_posts p set status = 'processing', attempts = p.attempts + 1, retry_at = now() + interval '5 minutes'
    from picked where p.id = picked.id
  returning p.id, p.revision, picked.auto_publish, p.text, p.links, p.forwarded;
end;
$$;

-- Manda un mensaje analizado a la cola de revisión. Devuelve false si se editó mientras tanto.
create function send_to_review(p_id uuid, p_revision int, p_asin text, p_reasons text[])
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.source_posts
     set status = 'pending_review', reasons = p_reasons, retry_at = null, processed_at = now(),
         product_id = (select pr.id from public.products pr where pr.asin = p_asin)
   where id = p_id and revision = p_revision and status = 'processing';
  return found;
end;
$$;

-- Anota un fallo y deja el mensaje para otro intento: 1, 2, 4 y 8 minutos después.
create function retry_source_post(p_id uuid, p_revision int, p_error text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.source_posts
     set status = 'received', retry_at = now() + interval '1 minute' * power(2, attempts - 1)
   where id = p_id and revision = p_revision and status = 'processing';
  if not found then return false; end if;
  perform public.log_automation('analisis', 'error', p_error, null, p_id);
  return true;
end;
$$;

revoke execute on function
  record_audit(), log_automation(text, text, text, uuid, uuid), record_bot_membership(bigint, text, boolean),
  ingest_channel_post(bigint, bigint, bigint, text, timestamptz, text, text[], boolean),
  claim_source_posts(int), send_to_review(uuid, int, text, text[]), retry_source_post(uuid, int, text)
from public, anon, authenticated;

grant usage on schema public to chollista_automation;
grant execute on function
  log_automation(text, text, text, uuid, uuid), record_bot_membership(bigint, text, boolean),
  ingest_channel_post(bigint, bigint, bigint, text, timestamptz, text, text[], boolean),
  claim_source_posts(int), send_to_review(uuid, int, text, text[]), retry_source_post(uuid, int, text)
to chollista_automation;

-- ───────────── Permisos de lectura y escritura ─────────────

alter table creators enable row level security;
alter table sources enable row level security;
alter table source_posts enable row level security;
alter table source_events enable row level security;
alter table automation_logs enable row level security;
alter table audit_log enable row level security;

-- Supabase puede conceder todo a estos roles por defecto: se empieza de cero.
revoke all on categories, products, favorites, deals, deal_prices, affiliate_links, admin_users,
  creators, sources, source_posts, source_events, automation_logs, audit_log from anon, authenticated;

drop policy "public read categories" on categories;
drop policy "public read products" on products;
drop policy "public read favorites" on favorites;
drop policy "public read deals" on deals;
drop policy "public read deal prices" on deal_prices;
drop policy "admin all categories" on categories;
drop policy "admin all products" on products;
drop policy "admin all favorites" on favorites;
drop policy "admin all deals" on deals;
drop policy "admin all deal prices" on deal_prices;
drop policy "admin all affiliate links" on affiliate_links;
drop policy "admin read admins" on admin_users;

-- Público: solo lo publicado y solo las columnas que se muestran.
-- El historial de precios es interno y no se puede leer.
grant select (id, name, description, sort_order, is_active) on categories to anon;
grant select (id, slug, name, brand, description, category_id, subcategory, asin, link_status, image_url, image_alt, image_source, keywords, status) on products to anon;
grant select (id, product_id, category_id, editorial_note, featured, sort_order, status, published_at) on favorites to anon;
grant select (id, product_id, category_id, headline, summary, highlights, status, published_at, valid_until) on deals to anon;

create policy "publico: categorias" on categories for select to anon using (is_active);
create policy "publico: productos" on products for select to anon using (status = 'active');
create policy "publico: favoritos" on favorites for select to anon
  using (status = 'published' and exists (select 1 from products p where p.id = product_id and p.status = 'active'));
create policy "publico: chollos" on deals for select to anon
  using (status = 'published' and (valid_until is null or valid_until > now())
         and exists (select 1 from products p where p.id = product_id and p.status = 'active'));

-- Editores y propietario: catálogo y cola de revisión.
grant select, insert, update, delete on categories, products, favorites, deals to authenticated;
grant select, insert on deal_prices to authenticated; -- el historial no se corrige
grant select, update on source_posts to authenticated;
grant select on sources, source_events, automation_logs, affiliate_links, admin_users, creators, audit_log to authenticated;

create policy "panel: categorias" on categories for all to authenticated using (is_admin()) with check (is_admin());
create policy "panel: productos" on products for all to authenticated using (is_admin()) with check (is_admin());
create policy "panel: favoritos" on favorites for all to authenticated using (is_admin()) with check (is_admin());
create policy "panel: chollos" on deals for all to authenticated using (is_admin()) with check (is_admin());
create policy "panel: leer precios" on deal_prices for select to authenticated using (is_admin());
create policy "panel: anotar precios" on deal_prices for insert to authenticated with check (is_admin());
create policy "panel: leer cola" on source_posts for select to authenticated using (is_admin());
create policy "panel: decidir en la cola" on source_posts for update to authenticated using (is_admin()) with check (is_admin());
create policy "panel: leer canales" on sources for select to authenticated using (is_admin());
create policy "panel: leer avisos" on source_events for select to authenticated using (is_admin());
create policy "panel: leer registros" on automation_logs for select to authenticated using (is_admin());
create policy "panel: leer enlaces" on affiliate_links for select to authenticated using (is_admin());

-- Solo el propietario: colaboradores, canales, enlaces de afiliado, accesos y auditoría.
grant insert, update, delete on creators, sources, affiliate_links, admin_users to authenticated;
create policy "propietario: creadores" on creators for all to authenticated using (is_owner()) with check (is_owner());
create policy "propietario: canales" on sources for all to authenticated using (is_owner()) with check (is_owner());
create policy "propietario: enlaces" on affiliate_links for all to authenticated using (is_owner()) with check (is_owner());
create policy "propietario: accesos" on admin_users for all to authenticated using (is_owner()) with check (is_owner());
create policy "propietario: auditoria" on audit_log for select to authenticated using (is_owner());

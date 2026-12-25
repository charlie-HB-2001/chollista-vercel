-- Publicación automática desde Telegram, con filtros en lugar de revisión.
--   Grupo: quien participa envía un enlace de Amazon y el bot contesta con su ficha.
--   Canal: los productos de los mensajes de un canal autorizado.
-- Los dos publican en Favoritos, con su procedencia. Nunca crean un chollo: eso exige un descuento
-- comprobado en Amazon, y lo decide la web al leer el precio (src/lib/repository.ts).
-- No borra datos. La web anterior sigue funcionando con esta migración aplicada.

-- Un grupo lo autoriza el propietario, sin creador: es suyo y no se republica ningún texto ajeno.
alter table public.sources
  add column kind text not null default 'channel' check (kind in ('channel', 'group')),
  drop constraint sources_active_needs_permission,
  add constraint sources_active_needs_permission check (status <> 'active' or (authorized_at is not null and (kind = 'group' or creator_id is not null)));

-- Los canales publican solos salvo que el propietario lo desactive en el panel.
alter table public.sources alter column auto_publish set default true;
update public.sources set auto_publish = true;
-- El bot contesta en el propio canal con la ficha. Se puede desactivar canal a canal.
alter table public.sources add column replies boolean not null default true;

-- Quién ha propuesto un favorito. La web lo señala si no es de la selección propia.
alter table public.favorites add column origin text not null default 'editorial' check (origin in ('editorial', 'users', 'channel'));
grant select (origin) on public.favorites to anon;

-- El bot entra o sale de un grupo. Entrar no autoriza nada: queda pendiente.
create function public.record_bot_group(p_chat_id bigint, p_name text, p_is_member boolean) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_is_member then
    insert into public.sources (external_chat_id, channel_name, kind) values (p_chat_id, left(p_name, 255), 'group') on conflict do nothing;
  end if;
  return public.record_bot_membership(p_chat_id, p_name, p_is_member);
end;
$$;

-- Telegram cambia el número de un grupo al ampliarlo. Conserva la autorización que tuviera.
create function public.move_bot_group(p_from bigint, p_to bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.sources;
begin
  select * into old from public.sources where platform = 'telegram' and external_chat_id = p_from and kind = 'group' for update;
  if old.id is null or p_from = p_to then return; end if;
  insert into public.sources (external_chat_id, channel_name, kind, status, authorized_at)
  values (p_to, old.channel_name, 'group', old.status, old.authorized_at)
  on conflict (platform, external_chat_id) do update set status = excluded.status, authorized_at = excluded.authorized_at
    where public.sources.status = 'pending' and public.sources.kind = 'group';
  update public.sources set status = 'revoked' where id = old.id;
end;
$$;

create function public.group_is_active(p_chat_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group' and status = 'active');
$$;

-- Publica un producto en Favoritos, o encuentra el que ya había. Es interna: la usan las dos funciones siguientes.
--   published, existing · se puede enseñar su ficha
--   needs_name          · producto nuevo sin un nombre válido
--   blocked             · retirado por una persona o sin enlace: solo lo cambia el panel
--   limit               · demasiados productos nuevos en 24 horas
create function private.publish_favorite(
  p_source_id uuid, p_origin text, p_asin text, p_name text, p_slug text, p_category_id text,
  out outcome text, out product_id uuid, out product_slug text, out product_name text
) language plpgsql security definer set search_path = '' as $$
declare
  daily_limit constant int := 40;
  from_telegram constant text := 'Telegram, automático';
  item public.products;
  favorite public.favorites;
begin
  -- De uno en uno: dos mensajes a la vez no crean el mismo producto ni se saltan el límite.
  perform pg_advisory_xact_lock(hashtext('chollista.publish_favorite'));
  select * into item from public.products where asin = p_asin for update;
  if item.id is null then
    if p_name is null then outcome := 'needs_name'; return; end if;
    if (select count(*) from public.products where source_reference = from_telegram and created_at > now() - interval '24 hours') >= daily_limit then
      perform public.log_automation('telegram', 'warning', 'Límite diario de productos nuevos alcanzado', p_source_id);
      outcome := 'limit'; return;
    end if;
    insert into public.products (slug, name, description, category_id, asin, status, link_status, source_type, source_reference,
      verification_method, verified_on, verification_reference)
    values (p_slug, p_name,
      case p_origin when 'users' then 'Lo ha propuesto una persona de nuestro grupo de Telegram.' else 'Lo hemos visto en un canal de Telegram con el que colaboramos.' end
        || ' Consulta en Amazon su precio, sus características y las opiniones.',
      p_category_id, p_asin, 'active', 'resolved', 'import', from_telegram, 'link_resolution', (now() at time zone 'UTC')::date, from_telegram)
    returning * into item;
  elsif item.status <> 'active' or item.link_status = 'pending_review' then
    outcome := 'blocked'; return;
  end if;

  select * into favorite from public.favorites f where f.product_id = item.id;
  if favorite.id is null then
    insert into public.favorites (product_id, category_id, status, published_at, sort_order, origin)
    values (item.id, item.category_id, 'published', now(), 1000, p_origin);
    perform public.log_automation('telegram', 'ok', 'Publicado en Favoritos: ' || p_asin, p_source_id);
    outcome := 'published';
  elsif favorite.status = 'published' then
    outcome := 'existing';
  else
    outcome := 'blocked'; return;
  end if;
  product_id := item.id; product_slug := item.slug; product_name := item.name;
end;
$$;

-- Un producto pedido en el grupo. No se guarda quién lo pide ni el texto de su mensaje.
-- Además de lo anterior puede devolver duplicate y unauthorized.
create function public.publish_group_product(
  p_update_id bigint, p_chat_id bigint, p_message_id bigint, p_asin text, p_name text, p_slug text, p_category_id text
) returns table (outcome text, product_slug text, product_name text)
language plpgsql security definer set search_path = '' as $$
declare src public.sources;
begin
  select * into src from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group' for update;
  if src.id is null or src.status <> 'active' then return query select 'unauthorized', null::text, null::text; return; end if;
  insert into public.source_events (update_id, source_id, message_id, kind, text, sent_at) values (p_update_id, src.id, p_message_id, 'post', '', now())
  on conflict do nothing;
  if not found then return query select 'duplicate', null::text, null::text; return; end if;
  update public.sources set last_event_at = now() where id = src.id;
  return query select r.outcome, r.product_slug, r.product_name from private.publish_favorite(src.id, 'users', p_asin, p_name, p_slug, p_category_id) r;
end;
$$;

-- El producto de un mensaje de un canal. Si se publica, el mensaje sale de la cola.
-- El resultado puede ser además outdated (el mensaje ha cambiado) y manual (el canal exige revisión).
-- chat_id y message_id dicen a qué mensaje contestar; van vacíos si no hay que hacerlo.
create function public.publish_channel_product(
  p_id uuid, p_revision int, p_asin text, p_name text, p_slug text, p_category_id text,
  out outcome text, out product_slug text, out product_name text, out chat_id bigint, out message_id bigint
) language plpgsql security definer set search_path = '' as $$
declare
  post public.source_posts;
  src public.sources;
  result record;
begin
  select * into post from public.source_posts where id = p_id and revision = p_revision and status = 'processing' for update;
  if post.id is null then outcome := 'outdated'; return; end if;
  select * into src from public.sources where id = post.source_id;
  if src.status <> 'active' or src.kind <> 'channel' or not src.auto_publish then outcome := 'manual'; return; end if;
  select * into result from private.publish_favorite(post.source_id, 'channel', p_asin, p_name, p_slug, p_category_id);
  if result.outcome in ('published', 'existing') then
    update public.source_posts set status = 'processed', reasons = '{}', retry_at = null, processed_at = now(), product_id = result.product_id where id = post.id;
  end if;
  outcome := result.outcome; product_slug := result.product_slug; product_name := result.product_name;
  -- Al editar un mensaje no se repite la respuesta, salvo que la edición lo publique.
  if src.replies and (post.revision = 1 or outcome = 'published') then chat_id := src.external_chat_id; message_id := post.message_id; end if;
end;
$$;

-- Descarta un mensaje que no da nada que publicar, para que no espere a nadie.
create function public.skip_source_post(p_id uuid, p_revision int, p_reasons text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.source_posts set status = 'ignored', reasons = p_reasons, retry_at = null, processed_at = now()
   where id = p_id and revision = p_revision and status = 'processing';
  return found;
end;
$$;

revoke execute on function private.publish_favorite(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.record_bot_group(bigint, text, boolean), public.move_bot_group(bigint, bigint), public.group_is_active(bigint),
  public.publish_group_product(bigint, bigint, bigint, text, text, text, text), public.publish_channel_product(uuid, int, text, text, text, text),
  public.skip_source_post(uuid, int, text[]) from public, anon, authenticated;
grant execute on function public.record_bot_group(bigint, text, boolean), public.move_bot_group(bigint, bigint), public.group_is_active(bigint),
  public.publish_group_product(bigint, bigint, bigint, text, text, text, text), public.publish_channel_product(uuid, int, text, text, text, text),
  public.skip_source_post(uuid, int, text[]) to chollista_automation;

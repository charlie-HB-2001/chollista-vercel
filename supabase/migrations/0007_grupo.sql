-- Grupo de Telegram: quien participa envía un enlace de Amazon y el producto se publica solo.
-- Es la única publicación automática. Los canales de creadores siguen pasando por revisión.
-- No borra ni cambia datos. La web anterior sigue funcionando con esta migración aplicada.

-- Un grupo lo autoriza el propietario, sin creador: es suyo y no se republica ningún texto ajeno.
alter table public.sources
  add column kind text not null default 'channel' check (kind in ('channel', 'group')),
  drop constraint sources_active_needs_permission,
  add constraint sources_active_needs_permission check (status <> 'active' or (authorized_at is not null and (kind = 'group' or creator_id is not null)));

-- Cuándo se publicó a petición del grupo. Para retirar un producto se archiva, y el grupo no puede volver a publicarlo.
alter table public.products add column community_at timestamptz;
create index products_community_idx on public.products (community_at desc) where community_at is not null;
grant select (community_at) on public.products to anon;
alter policy "publico: productos" on public.products using (status = 'active' and (community_at is not null or private.product_is_listed(id)));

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

-- Publica un producto pedido en el grupo, o encuentra el que ya había. Devuelve el resultado:
--   published, existing · se puede enseñar su ficha
--   needs_name          · producto nuevo sin un nombre válido
--   blocked             · retirado o sin enlace: solo lo cambia una persona en el panel
--   limit               · demasiados productos nuevos en 24 horas
--   duplicate, unauthorized
-- No se guarda quién lo pide ni el texto de su mensaje.
create function public.publish_group_product(
  p_update_id bigint, p_chat_id bigint, p_message_id bigint, p_asin text, p_name text, p_slug text, p_category_id text
) returns table (outcome text, product_slug text, product_name text)
language plpgsql security definer set search_path = '' as $$
declare
  daily_limit constant int := 40;
  src public.sources;
  item public.products;
begin
  -- El bloqueo también evita que dos mensajes a la vez creen el mismo producto o se salten el límite.
  select * into src from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group' for update;
  if src.id is null or src.status <> 'active' then return query select 'unauthorized', null::text, null::text; return; end if;

  insert into public.source_events (update_id, source_id, message_id, kind, text, sent_at) values (p_update_id, src.id, p_message_id, 'post', '', now())
  on conflict do nothing;
  if not found then return query select 'duplicate', null::text, null::text; return; end if;
  update public.sources set last_event_at = now() where id = src.id;

  select * into item from public.products where asin = p_asin for update;
  if item.id is not null then
    if item.status <> 'active' or item.link_status = 'pending_review' then return query select 'blocked', null::text, null::text; return; end if;
    if item.community_at is null and not private.product_is_listed(item.id) then
      update public.products set community_at = now() where id = item.id;
      return query select 'published', item.slug, item.name; return;
    end if;
    return query select 'existing', item.slug, item.name; return;
  end if;

  if p_name is null then return query select 'needs_name', null::text, null::text; return; end if;
  if (select count(*) from public.products where source_reference = 'Grupo de Telegram' and created_at > now() - interval '24 hours') >= daily_limit then
    perform public.log_automation('grupo', 'warning', 'Límite diario de productos nuevos alcanzado', src.id);
    return query select 'limit', null::text, null::text; return;
  end if;

  insert into public.products (slug, name, description, category_id, asin, status, link_status, source_type, source_reference,
    verification_method, verified_on, verification_reference, community_at)
  values (p_slug, p_name, 'Producto pedido en el grupo de Telegram de Chollista. Consulta en Amazon su precio, sus características y las opiniones.',
    p_category_id, p_asin, 'active', 'resolved', 'import', 'Grupo de Telegram', 'link_resolution', (now() at time zone 'UTC')::date, 'Grupo de Telegram', now());
  perform public.log_automation('grupo', 'ok', 'Producto publicado: ' || p_asin, src.id);
  return query select 'published', p_slug, p_name;
end;
$$;

revoke execute on function public.record_bot_group(bigint, text, boolean), public.move_bot_group(bigint, bigint), public.group_is_active(bigint),
  public.publish_group_product(bigint, bigint, bigint, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_bot_group(bigint, text, boolean), public.move_bot_group(bigint, bigint), public.group_is_active(bigint),
  public.publish_group_product(bigint, bigint, bigint, text, text, text, text) to chollista_automation;

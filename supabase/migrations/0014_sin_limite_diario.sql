-- Quita el límite de 40 productos nuevos al día que ponía la 0007, y recupera los mensajes que rechazó.
-- Se aplica ANTES de publicar la web. La versión anterior sigue funcionando con esta migración aplicada.

-- Publica un producto en Favoritos, o encuentra el que ya había. Es interna: la usan las dos funciones siguientes.
--   published, existing · se puede enseñar su ficha
--   needs_name          · producto nuevo sin un nombre válido
--   blocked             · retirado por una persona o sin enlace: solo lo cambia el panel
create or replace function private.publish_favorite(
  p_source_id uuid, p_origin text, p_asin text, p_name text, p_slug text, p_category_id text,
  out outcome text, out product_id uuid, out product_slug text, out product_name text
) language plpgsql security definer set search_path = '' as $$
declare
  from_telegram constant text := 'Telegram, automático';
  item public.products;
  favorite public.favorites;
begin
  -- De uno en uno: dos mensajes a la vez no crean el mismo producto.
  perform pg_advisory_xact_lock(hashtext('chollista.publish_favorite'));
  select * into item from public.products where asin = p_asin for update;
  if item.id is null then
    if p_name is null then outcome := 'needs_name'; return; end if;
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

-- Mensajes que rechazó el límite, para añadirlos ahora: cada uno se entrega una sola vez. El rechazo y el aviso se
-- guardaron en la misma transacción, así que tienen la misma hora exacta. Como mucho 15: Telegram admite 20 envíos por minuto.
create function public.take_limited_messages() returns table (chat_id bigint, message_id bigint, update_id bigint)
language sql security definer set search_path = '' as $$
  with chosen as (
    select l.id, s.external_chat_id, e.message_id, e.update_id
      from public.automation_logs l
      join public.source_events e on e.source_id = l.source_id and e.received_at = l.created_at
      join public.sources s on s.id = l.source_id and s.kind = 'group' and s.status = 'active'
     where l.message = 'Límite diario de productos nuevos alcanzado' and l.created_at > now() - interval '3 days'
     order by l.id limit 15 for update of l skip locked
  ), marked as (
    update public.automation_logs l set message = l.message || ' (recuperado después)' from chosen where l.id = chosen.id returning l.id
  )
  select c.external_chat_id, c.message_id, c.update_id from chosen c join marked using (id) order by c.message_id;
$$;
revoke execute on function public.take_limited_messages() from public, anon, authenticated;
grant execute on function public.take_limited_messages() to chollista_automation;

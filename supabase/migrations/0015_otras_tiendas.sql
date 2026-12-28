-- Productos de tiendas que no son Amazon: AliExpress y las de Awin. Los publica el grupo de Telegram, en Favoritos.
-- Se aplica ANTES de publicar la web, que lee dos columnas nuevas. La versión anterior sigue funcionando con ella aplicada.
-- No borra ni cambia datos.

-- Un producto es de Amazon (tiene ASIN, o le falta) o de otra tienda (tiene las tres columnas).
alter table public.products
  add column store text,
  add column store_url text,
  add column affiliate_url text,
  add constraint products_store_complete check (num_nulls(store, store_url, affiliate_url) in (0, 3) and (store is null or asin is null)),
  add constraint products_store_name check (length(btrim(store)) between 1 and 60 and store !~* 'https?://|www\.'),
  add constraint products_store_url check (store_url ~ '^https://[^/?#@ ]+/' and length(store_url) <= 2048),
  -- Solo enlaces de los dos programas en los que participamos.
  add constraint products_affiliate_url check (affiliate_url ~ '^https://(s\.click\.aliexpress\.com/|www\.awin1\.com/cread\.php\?)' and length(affiliate_url) <= 4096),
  drop constraint products_link_needs_asin,
  add constraint products_link_needs_asin check (asin is not null or store_url is not null or link_status = 'pending_review');
create unique index products_store_url_unique on public.products (store_url) where store_url is not null;
grant select (store, affiliate_url) on public.products to anon;

-- Lo que hacía publish_favorite (0014), ahora con cualquier tienda. Con p_store, p_asin va vacío.
--   published, existing · se puede enseñar su ficha
--   needs_name          · producto nuevo sin un nombre válido
--   blocked             · retirado por una persona o sin enlace: solo lo cambia el panel
create function private.publish_product(
  p_source_id uuid, p_origin text, p_asin text, p_store text, p_store_url text, p_affiliate_url text, p_name text, p_slug text, p_category_id text,
  out outcome text, out product_id uuid, out product_slug text, out product_name text
) language plpgsql security definer set search_path = '' as $$
declare
  from_telegram constant text := 'Telegram, automático';
  item public.products;
  favorite public.favorites;
begin
  -- De uno en uno: dos mensajes a la vez no crean el mismo producto.
  perform pg_advisory_xact_lock(hashtext('chollista.publish_favorite'));
  if p_store is null then
    select * into item from public.products where asin = p_asin for update;
  else
    select * into item from public.products where store_url = p_store_url for update;
  end if;
  if item.id is null then
    if p_name is null then outcome := 'needs_name'; return; end if;
    insert into public.products (slug, name, description, category_id, asin, store, store_url, affiliate_url, status, link_status, source_type, source_reference,
      verification_method, verified_on, verification_reference)
    values (p_slug, p_name,
      case p_origin when 'users' then 'Lo ha propuesto una persona de nuestro grupo de Telegram.' else 'Lo hemos visto en un canal de Telegram con el que colaboramos.' end
        || ' Consulta en ' || coalesce(p_store, 'Amazon') || ' su precio, sus características y las opiniones.',
      p_category_id, p_asin, p_store, p_store_url, p_affiliate_url, 'active', 'resolved', 'import', from_telegram, 'link_resolution', (now() at time zone 'UTC')::date, from_telegram)
    returning * into item;
  elsif item.status <> 'active' or item.link_status = 'pending_review' then
    outcome := 'blocked'; return;
  end if;

  select * into favorite from public.favorites f where f.product_id = item.id;
  if favorite.id is null then
    insert into public.favorites (product_id, category_id, status, published_at, sort_order, origin)
    values (item.id, item.category_id, 'published', now(), 1000, p_origin);
    perform public.log_automation('telegram', 'ok', 'Publicado en Favoritos: ' || coalesce(p_asin, p_store || ', ' || item.slug), p_source_id);
    outcome := 'published';
  elsif favorite.status = 'published' then
    outcome := 'existing';
  else
    outcome := 'blocked'; return;
  end if;
  product_id := item.id; product_slug := item.slug; product_name := item.name;
end;
$$;

-- La usan las funciones de grupos y canales de la 0007 y la 0011, que no cambian.
create or replace function private.publish_favorite(
  p_source_id uuid, p_origin text, p_asin text, p_name text, p_slug text, p_category_id text,
  out outcome text, out product_id uuid, out product_slug text, out product_name text
) language sql security definer set search_path = '' as $$
  select r.outcome, r.product_id, r.product_slug, r.product_name
    from private.publish_product(p_source_id, p_origin, p_asin, null, null, null, p_name, p_slug, p_category_id) r;
$$;

-- Un producto de otra tienda pedido en el grupo. Sigue los mismos pasos que publish_group_product.
create function public.publish_group_offer(
  p_update_id bigint, p_chat_id bigint, p_message_id bigint, p_store text, p_store_url text, p_affiliate_url text, p_name text, p_slug text, p_category_id text
) returns table (outcome text, product_slug text, product_name text)
language plpgsql security definer set search_path = '' as $$
declare src public.sources;
begin
  if p_store is null or p_store_url is null then raise exception 'Falta la tienda' using errcode = '22023'; end if;
  select * into src from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group' for update;
  if src.id is null or src.status <> 'active' then return query select 'unauthorized', null::text, null::text; return; end if;
  insert into public.source_events (update_id, source_id, message_id, kind, text, sent_at) values (p_update_id, src.id, p_message_id, 'post', '', now())
  on conflict do nothing;
  if not found then return query select 'duplicate', null::text, null::text; return; end if;
  update public.sources set last_event_at = now() where id = src.id;
  return query select r.outcome, r.product_slug, r.product_name
    from private.publish_product(src.id, 'users', null, p_store, p_store_url, p_affiliate_url, p_name, p_slug, p_category_id) r;
end;
$$;

revoke execute on function private.publish_product(uuid, text, text, text, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.publish_group_offer(bigint, bigint, bigint, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.publish_group_offer(bigint, bigint, bigint, text, text, text, text, text, text) to chollista_automation;

-- Igual que en la 0008: solo cambia que un producto sin ASIN se anota con la dirección de su ficha. Sin esto, corregirlo fallaría.
create or replace function public.correct_group_product(
  p_chat_id bigint, p_slug text, p_name text, p_category_id text, p_retire boolean,
  out outcome text, out product_name text
) language plpgsql security definer set search_path = '' as $$
declare
  src public.sources;
  item public.products;
begin
  select * into src from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group';
  if src.id is null or src.status <> 'active' then outcome := 'unauthorized'; return; end if;
  -- El mismo bloqueo que al publicar: así no se cruza con otro mensaje del mismo producto.
  perform pg_advisory_xact_lock(hashtext('chollista.publish_favorite'));
  select p.* into item from public.products p join public.favorites f on f.product_id = p.id
   where p.slug = p_slug and p.source_reference = 'Telegram, automático' and p.status = 'active' and f.origin = 'users' and f.status = 'published'
   for update of p;
  if item.id is null then outcome := 'not_ours'; return; end if;

  if p_retire then
    -- Archivado, Telegram no puede volver a publicarlo.
    update public.products set status = 'archived' where id = item.id;
    outcome := 'retired'; product_name := item.name;
    perform public.log_automation('telegram', 'ok', 'Retirado desde el grupo: ' || coalesce(item.asin, item.slug), src.id);
    return;
  end if;

  if p_name is null and p_category_id is null then raise exception 'Falta qué corregir' using errcode = 'P0001'; end if;
  -- La dirección de la ficha no cambia: ya está enviada al grupo.
  update public.products set name = coalesce(p_name, name), category_id = coalesce(p_category_id, category_id) where id = item.id;
  -- Si la categoría se deduce del nombre, se respeta la que se le haya puesto a mano al favorito. Si se pide, manda.
  if p_category_id is not null then
    update public.favorites set category_id = p_category_id where product_id = item.id and (p_name is null or category_id = item.category_id);
  end if;
  outcome := 'updated'; product_name := coalesce(p_name, item.name);
  perform public.log_automation('telegram', 'ok', 'Corregido desde el grupo: ' || coalesce(item.asin, item.slug), src.id);
end;
$$;

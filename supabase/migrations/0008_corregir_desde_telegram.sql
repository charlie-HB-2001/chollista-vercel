-- Corregir o retirar desde el grupo un producto que ha publicado Telegram.
-- Quién puede pedirlo lo comprueba la web: solo los administradores del grupo.
-- No cambia tablas ni datos. La web funciona sin esta migración: esas dos órdenes dicen que no están activadas.
--   updated, retired · hecho; product_name es el nombre que queda
--   not_ours         · no existe, ya está retirado o no lo ha añadido un grupo: solo lo cambia el panel
--   unauthorized     · el grupo no está autorizado
create function public.correct_group_product(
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
    perform public.log_automation('telegram', 'ok', 'Retirado desde el grupo: ' || item.asin, src.id);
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
  perform public.log_automation('telegram', 'ok', 'Corregido desde el grupo: ' || item.asin, src.id);
end;
$$;

revoke execute on function public.correct_group_product(bigint, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.correct_group_product(bigint, text, text, text, boolean) to chollista_automation;

-- Varios productos en un mismo mensaje de un canal. Solo añade una función: la de un producto sigue igual.
-- p_products: hasta 20 objetos {asin, name, slug, category_id}, sin repetir.
-- outcome: done, outdated (el mensaje ha cambiado) o manual (el canal exige revisión).
-- items: un objeto {asin, outcome, slug, name} por producto, en el mismo orden.
-- El mensaje sale de la cola si no queda nada que completar. Si falta algo, sigue en proceso y quien llama lo manda a revisión.
-- chat_id y message_id dicen a qué mensaje contestar; van vacíos si no hay que hacerlo.
create function public.publish_channel_products(
  p_id uuid, p_revision int, p_products jsonb,
  out outcome text, out items jsonb, out chat_id bigint, out message_id bigint
) language plpgsql security definer set search_path = '' as $$
declare
  post public.source_posts;
  src public.sources;
  wanted jsonb;
  result record;
  first_id uuid;
  is_new boolean := false;
  unfinished boolean := false;
begin
  items := '[]';
  if jsonb_array_length(p_products) > 20 then raise exception 'Demasiados productos en un mensaje' using errcode = '22023'; end if;
  select * into post from public.source_posts where id = p_id and revision = p_revision and status = 'processing' for update;
  if post.id is null then outcome := 'outdated'; return; end if;
  select * into src from public.sources where id = post.source_id;
  if src.status <> 'active' or src.kind <> 'channel' or not src.auto_publish then outcome := 'manual'; return; end if;

  for wanted in select value from jsonb_array_elements(p_products) with ordinality order by ordinality loop
    select * into result from private.publish_favorite(post.source_id, 'channel', wanted->>'asin', wanted->>'name', wanted->>'slug', wanted->>'category_id');
    items := items || jsonb_build_object('asin', wanted->>'asin', 'outcome', result.outcome, 'slug', result.product_slug, 'name', result.product_name);
    first_id := coalesce(first_id, result.product_id);
    is_new := is_new or result.outcome = 'published';
    unfinished := unfinished or result.outcome in ('needs_name', 'limit');
  end loop;

  if first_id is not null and not unfinished then
    update public.source_posts set status = 'processed', reasons = '{}', retry_at = null, processed_at = now(), product_id = first_id where id = post.id;
  end if;
  outcome := 'done';
  -- Al editar un mensaje no se repite la respuesta, salvo que la edición publique algo.
  if src.replies and (post.revision = 1 or is_new) then chat_id := src.external_chat_id; message_id := post.message_id; end if;
end;
$$;

revoke execute on function public.publish_channel_products(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function public.publish_channel_products(uuid, int, jsonb) to chollista_automation;

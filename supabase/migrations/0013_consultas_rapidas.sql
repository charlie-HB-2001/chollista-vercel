-- Los permisos se comprueban una vez por consulta, no una vez por fila. Quién puede ver o cambiar qué no varía.
-- No depende de la 0012. La web anterior sigue funcionando con esta migración aplicada.

-- Productos con ficha pública: están en Favoritos o han sido chollo. Es lo que miraba private.product_is_listed(id) fila a fila.
create function private.listed_products() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select product_id from public.favorites where status = 'published'
  union
  select product_id from public.deals where status in ('published', 'expired', 'unavailable');
$$;
revoke execute on function private.listed_products() from public;
grant execute on function private.listed_products() to anon;
alter policy "publico: productos" on public.products using (status = 'active' and id in (select private.listed_products()));

drop function private.product_is_listed(uuid);

alter policy "panel: leer precios" on public.deal_prices using ((select public.is_admin()));
alter policy "panel: leer cola" on public.source_posts using ((select public.is_admin()));
alter policy "panel: leer canales" on public.sources using ((select public.is_admin()));
alter policy "panel: leer avisos" on public.source_events using ((select public.is_admin()));
alter policy "panel: leer registros" on public.automation_logs using ((select public.is_admin()));
alter policy "panel: leer enlaces" on public.affiliate_links using ((select public.is_admin()));
alter policy "panel: leer pulsaciones" on public.amazon_clicks using ((select public.is_admin()));
alter policy "propietario: auditoria" on public.audit_log using ((select public.is_owner()));

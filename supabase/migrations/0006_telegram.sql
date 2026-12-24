-- Recepción de Telegram: lo mínimo que el análisis necesita saber del catálogo.
-- Solo la ejecuta la automatización, que sigue sin poder leer tablas ni publicar.
create function public.products_for_review(p_asins text[])
returns table (id text, asin text, status text, link_status text)
language sql stable security definer set search_path = '' as $$
  select p.app_id, p.asin, p.status::text, p.link_status::text from public.products p where p.asin = any (p_asins[1:20]);
$$;
revoke execute on function public.products_for_review(text[]) from public, anon, authenticated;
grant execute on function public.products_for_review(text[]) to chollista_automation;

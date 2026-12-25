-- Recuento anónimo de pulsaciones en los enlaces a Amazon: cuántas por día, producto y página.
-- No guarda quién pulsa, la hora, la dirección IP ni el navegador, así que no se puede saber qué hizo una persona.
-- No depende de la 0008 ni de la 0009. La web anterior sigue funcionando con esta migración aplicada.

create table public.amazon_clicks (
  product_id uuid not null references public.products (id) on delete restrict,
  day date not null,
  page text not null check (page ~ '^/[a-z0-9/-]{0,119}$'),   -- sin búsqueda ni filtros: podrían decir algo de quien pulsa
  clicks int not null default 1 check (clicks > 0),
  primary key (product_id, day, page)
);
alter table public.amazon_clicks enable row level security;
revoke all on public.amazon_clicks from anon, authenticated;
grant select on public.amazon_clicks to authenticated;
create policy "panel: leer pulsaciones" on public.amazon_clicks for select to authenticated using (public.is_admin());

-- Suma una. Un producto que no se enseña en la web no cuenta.
create function public.count_amazon_click(p_slug text, p_page text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.amazon_clicks (product_id, day, page)
  select id, (now() at time zone 'Europe/Madrid')::date, p_page from public.products where slug = p_slug and status = 'active'
  on conflict (product_id, day, page) do update set clicks = public.amazon_clicks.clicks + 1;
  return found;
end;
$$;
revoke execute on function public.count_amazon_click(text, text) from public, anon, authenticated;
grant execute on function public.count_amazon_click(text, text) to chollista_automation;

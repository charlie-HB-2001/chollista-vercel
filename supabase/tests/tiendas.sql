-- Pruebas de la migración 0015: productos de AliExpress y de Awin.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into categories (id, name) values ('otros', 'Otros');
insert into sources (external_chat_id, channel_name, kind, status, authorized_at) values (-7, 'Grupo', 'group', 'active', now());
create function pg_temp.offer(update_id int, item text, affiliate text default 'https://s.click.aliexpress.com/e/_abc', chat bigint default -7) returns text language sql as $$
  select outcome || coalesce(':' || product_slug, '')
  from publish_group_offer(update_id, chat, update_id, 'AliExpress', 'https://es.aliexpress.com/item/' || item || '.html', affiliate, 'Lámpara de mesa', 'lampara-' || item, 'otros');
$$;

set role chollista_automation;
select pg_temp.equal('publica', pg_temp.offer(1, '1005001'), 'published:lampara-1005001');
select pg_temp.equal('aviso repetido', pg_temp.offer(1, '1005001'), 'duplicate');
select pg_temp.equal('ya estaba', pg_temp.offer(2, '1005001'), 'existing:lampara-1005001');
select pg_temp.equal('sin autorizar', pg_temp.offer(3, '1005002', chat => -8), 'unauthorized');
select pg_temp.equal('los de Amazon siguen igual', (select outcome from publish_group_product(4, -7, 4, 'B000000001', 'Botella térmica', 'botella-b000000001', 'otros')), 'published');
do $$
begin
  perform pg_temp.offer(5, '1005003', 'https://ejemplo.com/?a=s.click.aliexpress.com/');
  raise exception 'Admite un enlace de afiliado de otro programa';
exception when check_violation then null;
end;
$$;

set role anon;
select pg_temp.equal('el público ve la tienda y el enlace', (select store || ' ' || affiliate_url from products where slug = 'lampara-1005001'), 'AliExpress https://s.click.aliexpress.com/e/_abc');
do $$
begin
  perform public.publish_group_offer(9, -7, 9, 'AliExpress', 'https://es.aliexpress.com/item/9.html', 'https://s.click.aliexpress.com/e/_a', 'Lámpara de mesa', 'x-y', 'otros');
  raise exception 'El público puede publicar';
exception when insufficient_privilege then null;
end;
$$;
reset role;
select pg_temp.equal('la descripción nombra la tienda', (select description like '%Consulta en AliExpress su precio%' from products where store is not null), true);
select pg_temp.equal('y la de Amazon, Amazon', (select description like '%Consulta en Amazon su precio%' from products where asin is not null), true);
select pg_temp.equal('señalado como propuesto', (select string_agg(origin, ' ') from favorites), 'users users');

-- Corregir y retirar desde el grupo también vale para un producto sin ASIN
set role chollista_automation;
select pg_temp.equal('corrige', (select outcome from correct_group_product(-7, 'lampara-1005001', 'Lámpara de pie', null, false)), 'updated');
select pg_temp.equal('retira', (select outcome from correct_group_product(-7, 'lampara-1005001', null, null, true)), 'retired');
select pg_temp.equal('no vuelve', pg_temp.offer(6, '1005001'), 'blocked');
reset role;

-- Un producto es de una tienda o de Amazon, no de las dos
do $$
begin
  update products set asin = 'B000000002' where store is not null;
  raise exception 'Admite un ASIN en un producto de otra tienda';
exception when check_violation then null;
end;
$$;

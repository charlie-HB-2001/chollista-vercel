-- Pruebas de la migración 0010: recuento anónimo de pulsaciones en los enlaces a Amazon.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
insert into admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-000000000001', 'editor');
insert into categories (id, name) values ('otros', 'Otros');
insert into products (slug, name, description, category_id, asin, status) values
  ('a', 'A', 'a', 'otros', 'B000000001', 'active'), ('b', 'B', 'b', 'otros', 'B000000002', 'archived');

set role chollista_automation;
select pg_temp.equal('cuenta', count_amazon_click('a', '/'), true);
select pg_temp.equal('suma', count_amazon_click('a', '/'), true);
select pg_temp.equal('por página', count_amazon_click('a', '/guias/una-guia'), true);
select pg_temp.equal('un producto retirado no cuenta', count_amazon_click('b', '/'), false);
select pg_temp.equal('uno que no existe tampoco', count_amazon_click('zz', '/'), false);
do $$
begin
  perform public.count_amazon_click('a', '/chollos?q=algo');
  raise exception 'Se ha guardado una búsqueda';
exception when check_violation then null;
end;
$$;
do $$
begin
  perform 1 from public.amazon_clicks;
  raise exception 'La automatización puede leer el recuento';
exception when insufficient_privilege then null;
end;
$$;
reset role;
select pg_temp.equal('una fila por producto, día y página', (select string_agg(page || '=' || clicks, ' ' order by page) from amazon_clicks), '/=2 /guias/una-guia=1');
select pg_temp.equal('sin nada más que eso', (select string_agg(column_name, ' ' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'amazon_clicks'), 'clicks day page product_id');

set role anon;
do $$
begin
  perform public.count_amazon_click('a', '/');
  raise exception 'El público puede contar sin pasar por la web';
exception when insufficient_privilege then null;
end;
$$;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select pg_temp.equal('un usuario cualquiera no lo ve', (select count(*) from amazon_clicks), 0::bigint);
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select pg_temp.equal('el panel sí', (select count(*) from amazon_clicks), 2::bigint);
do $$
begin
  update public.amazon_clicks set clicks = 99;
  raise exception 'El panel puede cambiar el recuento';
exception when insufficient_privilege then null;
end;
$$;

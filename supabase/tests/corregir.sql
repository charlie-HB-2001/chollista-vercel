-- Pruebas de la migración 0008: corregir o retirar un producto desde el grupo.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into categories (id, name) values ('otros', 'Otros'), ('cocina', 'Cocina'), ('belleza', 'Belleza');
insert into sources (external_chat_id, channel_name, kind, status, authorized_at) values (-7, 'Grupo', 'group', 'active', now()), (-8, 'Pausado', 'group', 'pending', null);
insert into products (slug, name, description, category_id, asin, status, link_status, verification_method, verified_on, verification_reference) values
  ('editorial', 'De la web', 'a', 'otros', 'B000000001', 'active', 'resolved', 'link_resolution', current_date, 'x');
insert into favorites (product_id, category_id, status, published_at) select id, 'otros', 'published', now() from products;
create function pg_temp.fix(slug text, name text default null, category text default null, retire boolean default false, chat bigint default -7) returns text language sql as $$
  select outcome || coalesce(':' || product_name, '') from correct_group_product(chat, slug, name, category, retire);
$$;

set role chollista_automation;
select publish_group_product(1, -7, 1, 'B000000002', 'Nombre malo', 'nombre-malo-b000000002', 'otros');
select publish_group_product(2, -7, 2, 'B000000003', 'Otro producto', 'otro-b000000003', 'otros');
select pg_temp.equal('cambia el nombre', pg_temp.fix('nombre-malo-b000000002', 'Freidora de aire', 'cocina'), 'updated:Freidora de aire');
select pg_temp.equal('sin pistas conserva la categoría', pg_temp.fix('nombre-malo-b000000002', 'Freidora grande'), 'updated:Freidora grande');
select pg_temp.equal('la selección propia no se toca', pg_temp.fix('editorial', 'Pirata'), 'not_ours');
select pg_temp.equal('ni se retira', pg_temp.fix('editorial', retire => true), 'not_ours');
select pg_temp.equal('no existe', pg_temp.fix('no-existe', 'Pirata'), 'not_ours');
select pg_temp.equal('grupo sin autorizar', pg_temp.fix('nombre-malo-b000000002', 'Pirata', chat => -8), 'unauthorized');
select pg_temp.equal('grupo desconocido', pg_temp.fix('nombre-malo-b000000002', 'Pirata', chat => -9), 'unauthorized');
reset role;
select pg_temp.equal('cambian a la vez producto y favorito', (select p.category_id || ' ' || f.category_id || ' ' || p.slug from products p join favorites f on f.product_id = p.id where p.asin = 'B000000002'), 'cocina cocina nombre-malo-b000000002');
update favorites set category_id = 'belleza' where product_id = (select id from products where asin = 'B000000002');
set role chollista_automation;
select pg_temp.fix('nombre-malo-b000000002', 'Freidora grande', 'otros');
reset role;
select pg_temp.equal('respeta la categoría puesta a mano', (select f.category_id from products p join favorites f on f.product_id = p.id where p.asin = 'B000000002'), 'belleza');

set role chollista_automation;
select pg_temp.equal('solo la categoría', pg_temp.fix('nombre-malo-b000000002', null, 'cocina'), 'updated:Freidora grande');
do $$
begin
  perform public.correct_group_product(-7, 'nombre-malo-b000000002', null, null, false);
  raise exception 'Ha aceptado una corrección vacía';
exception when sqlstate 'P0001' then
  if sqlerrm <> 'Falta qué corregir' then raise; end if;
end;
$$;
reset role;
select pg_temp.equal('la pedida manda sobre la del favorito', (select p.category_id || ' ' || f.category_id from products p join favorites f on f.product_id = p.id where p.asin = 'B000000002'), 'cocina cocina');

set role chollista_automation;
select pg_temp.equal('retira', pg_temp.fix('otro-b000000003', retire => true), 'retired:Otro producto');
select pg_temp.equal('una vez', pg_temp.fix('otro-b000000003', retire => true), 'not_ours');
select pg_temp.equal('y no vuelve', (select outcome from publish_group_product(3, -7, 3, 'B000000003', 'Otro producto', 'otro-b000000003', 'otros')), 'blocked');
set role anon;
select pg_temp.equal('el público deja de verlo', (select string_agg(slug, ' ' order by slug) from products), 'editorial nombre-malo-b000000002');
do $$
begin
  perform public.correct_group_product(-7, 'nombre-malo-b000000002', 'Pirata', null, false);
  raise exception 'El público puede corregir';
exception when insufficient_privilege then null;
end;
$$;
reset role;
select pg_temp.equal('queda anotado', (select count(*) from automation_logs where message ~ 'desde el grupo: B'), 5::bigint);
select pg_temp.equal('y auditado', (select count(*) from audit_log where table_name = 'products' and changes -> 'status' ->> 1 = 'archived'), 1::bigint);

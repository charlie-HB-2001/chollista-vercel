-- Pruebas de la migración 0004: reglas del catálogo, límites del editor y borrados.
-- Se ejecuta en una base de datos con las migraciones aplicadas y sin datos.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
-- Comprueba que una orden falla con el código de error indicado.
create function pg_temp.fails(command text, code text) returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate = code then return; end if;
    raise exception 'Se esperaba el error % y ha salido % (%): %', code, sqlstate, sqlerrm, command;
  end;
  raise exception 'Debería fallar: %', command;
end;
$$;

insert into auth.users (id) values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
insert into admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-000000000001', 'owner'), ('00000000-0000-0000-0000-000000000002', 'editor');
insert into categories (id, name) values ('cocina', 'Cocina');
insert into products (app_id, slug, name, description, category_id, asin, status) values
  ('p-favorito', 'favorito', 'Favorito', 'x', 'cocina', 'B000000001', 'active'),
  ('p-caducado', 'caducado', 'Caducado', 'x', 'cocina', 'B000000002', 'active'),
  ('p-preparado', 'preparado', 'Preparado', 'x', 'cocina', 'B000000003', 'active'),
  ('p-suelto', 'suelto', 'Suelto', 'x', 'cocina', null, 'pending_review');
insert into favorites (app_id, product_id, category_id, status, published_at) select 'fav-favorito', id, 'cocina', 'published', now() from products where app_id = 'p-favorito';
insert into deals (app_id, product_id, category_id, headline, status, published_at)
  select 'deal-caducado', id, 'cocina', 'Caducado', 'expired'::deal_status, now() from products where app_id = 'p-caducado'
  union all select 'deal-preparado', id, 'cocina', 'Preparado', 'pending', null from products where app_id = 'p-preparado';
insert into deal_prices (app_id, deal_id, product_id, price, source, reference, observed_at)
  select 'price-caducado', id, product_id, 10, 'source_document', 'doc', now() from deals where app_id = 'deal-caducado';

-- ───────────── Reglas ─────────────
select pg_temp.fails('update products set ' || c, '23514') from unnest(array[
  $$link_status = 'pending_review', asin = 'corto'$$,
  $$link_status = 'resolved'$$, -- sin decir cómo se comprobó
  $$link_status = 'verified', verification_method = 'link_resolution', verified_on = '2026-12-20', verification_reference = 'x'$$,
  $$verification_method = 'manual'$$,
  $$description = 'Cómpralo en https://ejemplo.com'$$,
  $$name = 'Oferta amzn.to/abc'$$,
  $$name = ' '$$,
  $$slug = 'Con Mayúsculas'$$,
  $$app_id = 'otro'$$,
  $$source_url = 'https://www.amazon.es/dp/B000000009'$$,
  $$source_url = 'https://www.amazon.es/dp/B000000001?tag=otro-21'$$,
  $$image_url = 'https://ejemplo.com/a.jpg'$$,
  $$image_url = 'https://ejemplo.com/a.jpg', image_alt = 'x', image_source = 'amazon_api'$$]) c;
select pg_temp.fails($$insert into products (slug, name, description, category_id, asin) values ('otro', 'x', 'x', 'cocina', 'B000000001')$$, '23505');
select pg_temp.fails($$insert into products (slug, name, description, category_id) values ('favorito', 'x', 'x', 'cocina')$$, '23505');
select pg_temp.fails($$insert into products (slug, name, description, category_id) values ('otro', 'x', 'x', 'no-existe')$$, '23503');
select pg_temp.fails('update deals set ' || c, '23514') from unnest(array[
  $$status = 'published', published_at = null$$,
  $$published_at = now(), valid_until = now() - interval '1 day'$$,
  $$highlights = '{bien,https://ejemplo.com}'$$]) c;
select pg_temp.fails('update deal_prices set ' || c, '23514') from unnest(array[
  'price = 0', 'previous_price = 5', $$currency = 'USD'$$, 'discount_percent = 20', 'verified_at = now()',
  $$source = 'manual_verified'$$, $$source = 'amazon_api'$$, 'rating_value = 4', 'rating_value = 6, rating_count = 1']) c;
select pg_temp.fails($$update deal_prices set product_id = (select id from products where app_id = 'p-favorito')$$, '23503');
insert into affiliate_links (product_id, associates_tag, url) select id, 'chollista0b-21', 'https://www.amazon.es/dp/B000000001?tag=chollista0b-21' from products where app_id = 'p-favorito';
select pg_temp.fails('update affiliate_links set ' || c, '23514') from unnest(array[
  $$associates_tag = 'otro-21'$$,
  $$url = 'https://www.amazon.es/dp/B000000001?tag=otro-21'$$,
  $$url = 'https://www.amazon.com/dp/B000000001?tag=chollista0b-21'$$,
  $$url = 'https://amzlink.to/abc'$$]) c;

-- ───────────── Borrados y propietario ─────────────
select pg_temp.fails($$delete from products where app_id = 'p-favorito'$$, '23503');
select pg_temp.fails($$delete from deals where app_id = 'deal-caducado'$$, '23503');
select pg_temp.fails($$delete from admin_users where role = 'owner'$$, '23514');
select pg_temp.fails($$update admin_users set role = 'editor'$$, '23514');
select pg_temp.fails($$delete from auth.users where id = '00000000-0000-0000-0000-000000000001'$$, '23514');

-- ───────────── Fecha de cambio ─────────────
update products set updated_at = '2026-01-01' where app_id = 'p-favorito';
select pg_temp.equal('una fecha explícita se respeta', (select updated_at from products where app_id = 'p-favorito'), '2026-01-01'::timestamptz);
update products set keywords = '{a}' where app_id = 'p-favorito';
select pg_temp.equal('y si no, se pone sola', (select updated_at > now() - interval '1 minute' from products where app_id = 'p-favorito'), true);

-- ───────────── Público ─────────────
set role anon;
select pg_temp.equal('ve lo publicado y lo que ha sido chollo, no lo preparado', (select string_agg(app_id, ',' order by app_id) from products), 'p-caducado,p-favorito');
select pg_temp.equal('el chollo caducado no se ve', (select count(*) from deals), 0::bigint);
select pg_temp.fails('select * from products', '42501');
select pg_temp.fails('delete from products', '42501');
reset role;

-- ───────────── Editor ─────────────
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into products (app_id, slug, name, description, category_id) values ('p-del-editor', 'del-editor', 'Nuevo', 'x', 'cocina');
update favorites set status = 'archived' where app_id = 'fav-favorito';
update deals set status = 'unavailable' where app_id = 'deal-caducado';
update categories set description = 'x' where id = 'cocina';
with d as (delete from products where app_id = 'p-del-editor' returning 1) select pg_temp.equal('no borra productos', (select count(*) from d), 0::bigint);
with d as (delete from favorites returning 1) select pg_temp.equal('ni favoritos', (select count(*) from d), 0::bigint);
with d as (delete from deals returning 1) select pg_temp.equal('ni chollos', (select count(*) from d), 0::bigint);
with d as (delete from categories returning 1) select pg_temp.equal('ni categorías', (select count(*) from d), 0::bigint);
select pg_temp.fails(c, '42501') from unnest(array[
  $$insert into categories (id, name) values ('nueva', 'Nueva')$$,
  $$update categories set id = 'otra'$$,
  $$update products set app_id = 'p-otro'$$,
  $$update products set created_at = now()$$,
  $$update source_posts set text = 'x'$$,
  $$insert into affiliate_links (product_id, associates_tag, url) select id, 'x-21', 'x' from products limit 1$$]) c;
with u as (update affiliate_links set status = 'archived' returning 1) select pg_temp.equal('no toca los enlaces de afiliado', (select count(*) from u), 0::bigint);

-- ───────────── Propietario ─────────────
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
insert into categories (id, name) values ('nueva', 'Nueva');
update affiliate_links set status = 'archived';
with d as (delete from products where app_id = 'p-del-editor' returning 1) select pg_temp.equal('el propietario borra lo que nadie usa', (select count(*) from d), 1::bigint);
with d as (delete from categories where id = 'nueva' returning 1) select pg_temp.equal('y una categoría vacía', (select count(*) from d), 1::bigint);
select pg_temp.fails('delete from deal_prices', '42501');
reset role;
reset request.jwt.claim.sub;

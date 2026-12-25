-- Pruebas de la migración 0007: publicación automática en un grupo de Telegram.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into categories (id, name) values ('otros', 'Otros');
insert into products (slug, name, description, category_id, asin, status, link_status, verification_method, verified_on, verification_reference) values
  ('archivado', 'Archivado', 'a', 'otros', 'B000000001', 'archived', 'resolved', 'link_resolution', current_date, 'x'),
  ('oculto', 'Oculto', 'a', 'otros', 'B000000002', 'active', 'resolved', 'link_resolution', current_date, 'x');
create function pg_temp.ask(update_id int, asin text, name text default 'Botella térmica', chat bigint default -7) returns text language sql as $$
  select outcome || coalesce(':' || product_slug, '') from publish_group_product(update_id, chat, update_id, asin, name, 'botella-' || lower(asin), 'otros');
$$;

set role chollista_automation;
select pg_temp.equal('entrar no autoriza', record_bot_group(-7, 'Grupo', true), 'pending');
select pg_temp.equal('sin autorizar', pg_temp.ask(1, 'B000000003'), 'unauthorized');
select pg_temp.equal('tampoco contesta', group_is_active(-7), false);
reset role;
select pg_temp.equal('queda como grupo', (select kind from sources), 'group');
update sources set status = 'active', authorized_at = now();
do $$
begin
  insert into sources (external_chat_id, status, authorized_at) values (-8, 'active', now());
  raise exception 'Un canal se ha autorizado sin creador';
exception when check_violation then null;
end;
$$;

set role chollista_automation;
select pg_temp.equal('autorizado', group_is_active(-7), true);
select pg_temp.equal('sin nombre', pg_temp.ask(2, 'B000000003', null), 'needs_name');
select pg_temp.equal('publica', pg_temp.ask(3, 'B000000003'), 'published:botella-b000000003');
select pg_temp.equal('aviso repetido', pg_temp.ask(3, 'B000000003'), 'duplicate');
select pg_temp.equal('ya estaba', pg_temp.ask(4, 'B000000003', null), 'existing:botella-b000000003');
select pg_temp.equal('retirado por una persona', pg_temp.ask(5, 'B000000001'), 'blocked');
select pg_temp.equal('preparado sin publicar', pg_temp.ask(6, 'B000000002'), 'published:oculto');
do $$
begin
  perform 1 from public.products;
  raise exception 'La automatización puede leer tablas';
exception when insufficient_privilege then null;
end;
$$;

set role anon;
select pg_temp.equal('el público ve los dos', (select string_agg(slug, ' ' order by slug) from products), 'botella-b000000003 oculto');
do $$
begin
  perform public.publish_group_product(9, -7, 9, 'B000000009', 'Botella térmica', 'x-y', 'otros');
  raise exception 'El público puede publicar';
exception when insufficient_privilege then null;
end;
$$;
reset role;
select pg_temp.equal('no se guarda el mensaje', (select count(*) from source_events where text <> '' or links <> '{}'), 0::bigint);
select pg_temp.equal('queda anotado', (select count(*) from audit_log where table_name = 'products' and action = 'insert' and actor is null and changes -> 'slug' ->> 1 like 'botella%'), 1::bigint);

-- Archivarlo lo quita de la web y el grupo no puede volver a publicarlo
update products set status = 'archived' where asin = 'B000000003';
select pg_temp.equal('no vuelve', pg_temp.ask(7, 'B000000003'), 'blocked');

-- Límite diario
select count(pg_temp.ask(100 + n, 'C' || lpad(n::text, 9, '0'))) from generate_series(1, 39) n \g /dev/null
select pg_temp.equal('límite de 40 al día', pg_temp.ask(200, 'B000000004'), 'limit');
select pg_temp.equal('lo que ya está sigue contestándose', pg_temp.ask(201, 'C000000001'), 'existing:botella-c000000001');

-- Al ampliarse, el grupo cambia de número y conserva la autorización
select move_bot_group(-7, -1007);
select pg_temp.equal('número nuevo', group_is_active(-1007), true);
select pg_temp.equal('número antiguo', group_is_active(-7), false);
select pg_temp.equal('echar al bot lo revoca', record_bot_group(-1007, 'Grupo', false), 'revoked');
select pg_temp.equal('volver a añadirlo no lo reactiva', record_bot_group(-1007, 'Grupo', true), 'revoked');

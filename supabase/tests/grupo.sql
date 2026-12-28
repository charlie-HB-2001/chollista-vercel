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
insert into creators (id, name) values ('20000000-0000-0000-0000-000000000001', 'Creador');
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
select pg_temp.equal('van a Favoritos, señalados', (select string_agg(origin || ':' || status, ' ') from favorites), 'users:published users:published');
select pg_temp.equal('y nunca a Chollos', (select count(*) from deals), 0::bigint);
select pg_temp.equal('queda anotado', (select count(*) from audit_log where table_name = 'products' and action = 'insert' and actor is null and changes -> 'slug' ->> 1 like 'botella%'), 1::bigint);

-- Quitarlo de Favoritos también impide que vuelva
update favorites set status = 'archived' where product_id = (select id from products where asin = 'B000000002');
select pg_temp.equal('no vuelve a Favoritos', pg_temp.ask(8, 'B000000002'), 'blocked');

-- Archivarlo lo quita de la web y el grupo no puede volver a publicarlo
update products set status = 'archived' where asin = 'B000000003';
select pg_temp.equal('no vuelve', pg_temp.ask(7, 'B000000003'), 'blocked');

-- Sin límite diario
select count(pg_temp.ask(100 + n, 'C' || lpad(n::text, 9, '0'))) from generate_series(1, 90) n \g /dev/null
select pg_temp.equal('no hay límite al día', pg_temp.ask(200, 'B000000004'), 'published:botella-b000000004');
select pg_temp.equal('lo que ya está sigue contestándose', pg_temp.ask(201, 'C000000001'), 'existing:botella-c000000001');

-- Lo que rechazó el límite antiguo se entrega una sola vez. El rechazo y el aviso llevan la misma hora.
insert into automation_logs (workflow, status, source_id, message, created_at)
  select 'telegram', 'warning', source_id, 'Límite diario de productos nuevos alcanzado', received_at from source_events where update_id = 5;
-- Aquí todo ocurre en una transacción: se separan las horas de los demás avisos.
update source_events set received_at = received_at - interval '1 minute' where update_id <> 5;
set role chollista_automation;
select pg_temp.equal('entrega el rechazado', (select string_agg(chat_id || ':' || message_id || ':' || update_id, ' ') from take_limited_messages()), '-7:5:5');
select pg_temp.equal('una sola vez', (select count(*) from take_limited_messages()), 0::bigint);
reset role;

-- Al ampliarse, el grupo cambia de número y conserva la autorización
select move_bot_group(-7, -1007);
select pg_temp.equal('número nuevo', group_is_active(-1007), true);
select pg_temp.equal('número antiguo', group_is_active(-7), false);
select pg_temp.equal('echar al bot lo revoca', record_bot_group(-1007, 'Grupo', false), 'revoked');
select pg_temp.equal('volver a añadirlo no lo reactiva', record_bot_group(-1007, 'Grupo', true), 'revoked');
-- Al hacer administrador al bot, el número nuevo puede llegar antes que el aviso del cambio, o después
insert into sources (external_chat_id, channel_name, kind, status, authorized_at) values (-21, 'Grupo', 'group', 'active', now()), (-22, 'Grupo', 'group', 'active', now());
select pg_temp.equal('llega antes el número nuevo', record_bot_group(-1021, 'Grupo', true), 'pending');
select move_bot_group(-21, -1021);
select pg_temp.equal('conserva la autorización', group_is_active(-1021), true);
select move_bot_group(-22, -1022);
select pg_temp.equal('llega después', record_bot_group(-1022, 'Grupo', true), 'active');

-- Canales: se publica solo, salvo que el propietario pida revisión
insert into sources (id, external_chat_id, creator_id, status, authorized_at) values ('30000000-0000-0000-0000-000000000001', -9, '20000000-0000-0000-0000-000000000001', 'active', now());
insert into source_posts (id, source_id, message_id, text, status, last_event_at, last_update_id) select ('40000000-0000-0000-0000-00000000000' || n)::uuid, '30000000-0000-0000-0000-000000000001', n, 'x', 'processing', now(), n from generate_series(1, 4) n;
update products set created_at = now() - interval '2 days';
create function pg_temp.post(n int, asin text, name text default 'Cafetera de prueba', revision int default 1) returns text language sql as $$
  select outcome || coalesce(':' || chat_id || ':' || message_id, '') from publish_channel_product(('40000000-0000-0000-0000-00000000000' || n)::uuid, revision, asin, name, 'cafetera-' || lower(asin), 'otros');
$$;
set role chollista_automation;
select pg_temp.equal('mensaje editado', pg_temp.post(1, 'D000000001', revision => 2), 'outdated');
select pg_temp.equal('publica', pg_temp.post(1, 'D000000001'), 'published:-9:1');
select pg_temp.equal('una sola vez', pg_temp.post(1, 'D000000001'), 'outdated');
select pg_temp.equal('sin nombre', pg_temp.post(2, 'D000000002', null), 'needs_name:-9:2');
select pg_temp.equal('descarta', skip_source_post('40000000-0000-0000-0000-000000000003', 1, '{sin_enlace}'), true);
reset role;
select pg_temp.equal('estados', (select string_agg(status::text, ' ' order by message_id) from source_posts), 'processed processing ignored processing');
select pg_temp.equal('señalado como de canal', (select origin from favorites f join products p on p.id = f.product_id where p.asin = 'D000000001'), 'channel');
update source_posts set status = 'processing', revision = 2 where message_id = 1;
select pg_temp.equal('una edición no repite la respuesta', pg_temp.post(1, 'D000000001', revision => 2), 'existing');
update sources set replies = false where external_chat_id = -9;
select pg_temp.equal('sin respuestas', pg_temp.post(2, 'D000000001'), 'existing');
update sources set auto_publish = false where external_chat_id = -9;
select pg_temp.equal('con revisión no publica', pg_temp.post(4, 'D000000004'), 'manual');

-- Varios productos en un mensaje de un canal
update sources set auto_publish = true, replies = true where external_chat_id = -9;
insert into source_posts (id, source_id, message_id, text, status, last_event_at, last_update_id) select ('50000000-0000-0000-0000-00000000000' || n)::uuid, '30000000-0000-0000-0000-000000000001', 50 + n, 'x', 'processing', now(), 50 + n from generate_series(1, 4) n;
create function pg_temp.several(n int, asins text[], revision int default 1) returns text language sql as $$
  select outcome || coalesce(':' || message_id, '') || ' ' || coalesce((select string_agg(i->>'outcome', ' ' order by o) from jsonb_array_elements(items) with ordinality x(i, o)), '')
  from publish_channel_products(('50000000-0000-0000-0000-00000000000' || n)::uuid, revision,
    -- Un producto que empieza por S llega sin nombre.
    (select jsonb_agg(jsonb_build_object('asin', a, 'name', case when a like 'S%' then null else 'Cafetera de prueba' end, 'slug', 'cafetera-' || lower(a), 'category_id', 'otros')) from unnest(asins) a));
$$;
create function pg_temp.post_status(n int) returns text language sql as $$ select status::text from source_posts where message_id = 50 + n $$;
set role chollista_automation;
select pg_temp.equal('varios: mensaje editado', pg_temp.several(1, '{E000000001}', 2), 'outdated ');
select pg_temp.equal('varios: publica los nuevos y reconoce los demás', pg_temp.several(1, '{E000000001,D000000001,E000000002}'), 'done:51 published existing published');
select pg_temp.equal('varios: una sola vez', pg_temp.several(1, '{E000000001}'), 'outdated ');
select pg_temp.equal('varios: falta un nombre', pg_temp.several(2, '{S000000001,E000000003}'), 'done:52 needs_name published');
select pg_temp.equal('varios: lo que falta va a revisión', send_to_review('50000000-0000-0000-0000-000000000002', 1, 'S000000001', '{producto_sin_nombre}'), true);
reset role;
select pg_temp.equal('varios: sale de la cola si está todo', pg_temp.post_status(1), 'processed');
select pg_temp.equal('varios: espera si falta algo', pg_temp.post_status(2), 'pending_review');
update products set status = 'archived' where asin in ('E000000001', 'E000000002');
select pg_temp.equal('varios: no republica lo retirado', pg_temp.several(3, '{E000000001,E000000002}'), 'done:53 blocked blocked');
select pg_temp.equal('varios: sin nada publicado no se da por hecho', pg_temp.post_status(3), 'processing');
update source_posts set revision = 2 where message_id = 53;
select pg_temp.equal('varios: una edición sin novedades no contesta', pg_temp.several(3, '{D000000001}', 2), 'done existing');
update sources set auto_publish = false where external_chat_id = -9;
select pg_temp.equal('varios: con revisión no publica', pg_temp.several(4, '{E000000004}'), 'manual ');
select pg_temp.equal('varios: nada creado', (select count(*) from products where asin = 'E000000004'), 0::bigint);
select pg_temp.equal('varios: solo la automatización', has_function_privilege('authenticated', 'publish_channel_products(uuid, int, jsonb)', 'execute') or has_function_privilege('anon', 'publish_channel_products(uuid, int, jsonb)', 'execute'), false);

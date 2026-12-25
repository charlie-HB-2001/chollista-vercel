-- Pruebas de permisos y de la cola de mensajes. Cualquier fallo detiene el script.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
-- Comprueba que una orden falla por falta de permisos.
create function pg_temp.denied(command text) returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when insufficient_privilege then return;
  end;
  raise exception 'Debería estar prohibido: %', command;
end;
$$;

-- Datos de prueba
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002'), ('00000000-0000-0000-0000-000000000003');
insert into admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-000000000001', 'owner'), ('00000000-0000-0000-0000-000000000002', 'editor');
insert into categories (id, name) values ('tecnologia', 'Tecnología');
insert into products (id, slug, name, description, category_id, asin, status, review_notes) values
  ('10000000-0000-0000-0000-000000000001', 'a', 'A', 'a', 'tecnologia', 'B000000001', 'active', 'nota interna'),
  ('10000000-0000-0000-0000-000000000002', 'b', 'B', 'b', 'tecnologia', 'B000000002', 'pending_review', null),
  ('10000000-0000-0000-0000-000000000003', 'c', 'C', 'c', 'tecnologia', 'B000000003', 'rejected', null);
insert into favorites (product_id, category_id, status, published_at) select id, 'tecnologia', 'published', now() from products;
insert into deals (product_id, category_id, headline, status, published_at, valid_until) values
  ('10000000-0000-0000-0000-000000000001', 'tecnologia', 'vigente', 'published', now(), null),
  ('10000000-0000-0000-0000-000000000001', 'tecnologia', 'caducado', 'published', now() - interval '2 days', now() - interval '1 day'),
  ('10000000-0000-0000-0000-000000000001', 'tecnologia', 'pendiente', 'pending', null, null),
  ('10000000-0000-0000-0000-000000000003', 'tecnologia', 'rechazado', 'published', now(), null);
insert into creators (id, name, contact_email) values ('20000000-0000-0000-0000-000000000001', 'Creador', 'privado@example.com');

-- Público
set role anon;
select pg_temp.equal('productos visibles', (select count(*) from products), 1::bigint);
select pg_temp.equal('favoritos visibles', (select count(*) from favorites), 1::bigint);
select pg_temp.equal('chollos visibles', (select string_agg(headline, ',') from deals), 'vigente');
select pg_temp.denied('select review_notes from products');
select pg_temp.denied('select source_reference from deals');
select pg_temp.denied('select source_post_id from deals');
select pg_temp.denied('insert into categories (id, name) values (''x'', ''x'')');
select pg_temp.denied('update products set name = ''x''');
select pg_temp.denied('select * from ' || t) from unnest(array['deal_prices', 'affiliate_links', 'admin_users', 'creators', 'sources', 'source_posts', 'source_events', 'automation_logs', 'audit_log', 'amazon_clicks']) t;
select pg_temp.denied('select claim_source_posts(1)');
select pg_temp.denied('select ingest_channel_post(1, 1, 1, ''post'', now(), '''', ''{}'', false)');
reset role;

-- Usuario con sesión que no es administrador
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
select pg_temp.equal('un usuario cualquiera no ve productos', (select count(*) from products), 0::bigint);
select pg_temp.equal('ni creadores', (select count(*) from creators), 0::bigint);
select pg_temp.denied('insert into categories (id, name) values (''x'', ''x'')');
select pg_temp.denied('insert into admin_users (auth_user_id, role) values (''00000000-0000-0000-0000-000000000003'', ''owner'')');

-- Editor: catálogo sí; colaboradores, accesos y auditoría no
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select pg_temp.equal('el editor ve todos los productos', (select count(*) from products), 3::bigint);
update products set name = 'A2' where slug = 'a';
select pg_temp.equal('el editor no ve creadores', (select count(*) from creators), 0::bigint);
select pg_temp.equal('ni la auditoría', (select count(*) from audit_log), 0::bigint);
select pg_temp.denied('insert into sources (external_chat_id) values (5)');
select pg_temp.denied('insert into admin_users (auth_user_id, role) values (''00000000-0000-0000-0000-000000000003'', ''editor'')');
with changed as (update admin_users set role = 'owner' where auth_user_id = '00000000-0000-0000-0000-000000000002' returning 1)
select pg_temp.equal('no puede ascenderse', (select count(*) from changed), 0::bigint);
select pg_temp.denied('delete from deal_prices');

-- Propietario
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select pg_temp.equal('la auditoría anota quién y qué cambió',
  (select changes ->> 'name' from audit_log where actor = '00000000-0000-0000-0000-000000000002' and table_name = 'products'), '["A", "A2"]');
select pg_temp.equal('sin el correo del creador', (select count(*) from audit_log where changes::text like '%privado@%'), 0::bigint);
select pg_temp.denied('delete from audit_log');
select pg_temp.denied('insert into audit_log (action, table_name, record_id, changes) values (''x'', ''x'', ''x'', ''{}'')');
reset role;
reset request.jwt.claim.sub;

-- Automatización: solo sus funciones, y ninguna publica
set role chollista_automation;
select pg_temp.denied('select * from products');
select pg_temp.denied('update deals set status = ''published''');
select pg_temp.equal('del catálogo solo ve lo que pide', (select count(*) from products_for_review('{B000000001,NOEXISTE00}')), 1::bigint);
select pg_temp.equal('canal desconocido', ingest_channel_post(1, -100, 1, 'post', now(), 'x', '{}', false), 'unauthorized');
select pg_temp.equal('añadir el bot no autoriza', record_bot_membership(-100, 'Canal', true), 'pending');
select pg_temp.equal('canal pendiente', ingest_channel_post(2, -100, 1, 'post', now(), 'x', '{}', false), 'unauthorized');
reset role;
select pg_temp.equal('no se guarda nada sin autorización', (select count(*) from source_events), 0::bigint);

do $$
begin
  update sources set status = 'active' where external_chat_id = -100;
  raise exception 'Se ha activado un canal sin creador ni autorización';
exception when check_violation then null;
end;
$$;
update sources set status = 'active', authorized_at = now(), creator_id = '20000000-0000-0000-0000-000000000001' where external_chat_id = -100;

set role chollista_automation;
select pg_temp.equal('publicación', ingest_channel_post(3, -100, 1, 'post', '2026-01-01 10:00Z', 'uno', '{https://a}', false), 'recorded');
select pg_temp.equal('reenvío de Telegram', ingest_channel_post(3, -100, 1, 'post', '2026-01-01 10:00Z', 'uno', '{https://a}', false), 'duplicate');
select pg_temp.equal('reserva', (select count(*) from claim_source_posts()), 1::bigint);
select pg_temp.equal('no se reserva dos veces', (select count(*) from claim_source_posts()), 0::bigint);
select pg_temp.equal('edición mientras se analiza', ingest_channel_post(4, -100, 1, 'edit', '2026-01-01 10:05Z', 'dos', '{https://b}', false), 'updated');
reset role;
select id as post_id from source_posts \gset
set role chollista_automation;
select pg_temp.equal('el análisis antiguo se descarta', send_to_review(:'post_id', 1, 'B000000001', '{}'), false);
select pg_temp.equal('edición atrasada', ingest_channel_post(5, -100, 1, 'edit', '2026-01-01 10:01Z', 'vieja', '{}', false), 'outdated');
select pg_temp.equal('edición sin cambios', ingest_channel_post(6, -100, 1, 'edit', '2026-01-01 10:06Z', 'dos', '{https://b}', false), 'unchanged');
select pg_temp.equal('nueva reserva', (select string_agg(revision || text, ',') from claim_source_posts()), '2dos');
select pg_temp.equal('fallo con reintento', retry_source_post(:'post_id', 2, 'Error en bot123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'), true);
select pg_temp.equal('espera antes de reintentar', (select count(*) from claim_source_posts()), 0::bigint);
reset role;
select pg_temp.equal('el registro no guarda el token', (select count(*) from automation_logs where message like '%AAAA%'), 0::bigint);
select pg_temp.equal('un solo mensaje', (select count(*) from source_posts), 1::bigint);
update source_posts set retry_at = null;
set role chollista_automation;
select count(*) from claim_source_posts() \g /dev/null
select pg_temp.equal('a revisión', send_to_review(:'post_id', 2, 'B000000001', '{producto_sin_verificar}'), true);
reset role;
select pg_temp.equal('queda ligado al producto', (select product_id from source_posts), '10000000-0000-0000-0000-000000000001'::uuid);

-- Una edición retira el chollo ya publicado, y un mensaje no da lugar a dos
insert into deals (product_id, category_id, headline, status, published_at, source_post_id) values ('10000000-0000-0000-0000-000000000001', 'tecnologia', 'de canal', 'published', now(), :'post_id');
do $$
begin
  insert into deals (product_id, category_id, headline, source_post_id) select product_id, category_id, 'repetido', source_post_id from deals where source_post_id is not null;
  raise exception 'Un mensaje ha creado dos chollos';
exception when unique_violation then null;
end;
$$;
select pg_temp.equal('edición posterior', ingest_channel_post(7, -100, 1, 'edit', '2026-01-01 11:00Z', 'tres', '{}', false), 'updated');
select pg_temp.equal('el chollo se retira', (select status::text from deals where source_post_id is not null), 'pending_review');

-- Tras cinco intentos deja de probar
update source_posts set attempts = 5;
select count(*) from claim_source_posts() \g /dev/null
select pg_temp.equal('fallo definitivo', (select status::text from source_posts), 'failed');

-- Retirar el bot revoca el canal, y volver a añadirlo no lo reactiva
select pg_temp.equal('bot retirado', record_bot_membership(-100, 'Canal', false), 'revoked');
select pg_temp.equal('bot añadido otra vez', record_bot_membership(-100, 'Canal', true), 'revoked');
select pg_temp.equal('canal revocado', ingest_channel_post(8, -100, 2, 'post', now(), 'x', '{}', false), 'unauthorized');
select pg_temp.equal('se conserva el historial', (select count(*) from source_events), 5::bigint);

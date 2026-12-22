-- Pruebas de la migración 0005: segundo factor, cola de revisión y cuentas.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
-- Comprueba que una orden falla con ese código de error.
create function pg_temp.fails(expected text, command text) returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate = expected then return; end if;
    raise;
  end;
  raise exception 'Debería fallar: %', command;
end;
$$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'propietario@example.com'), ('00000000-0000-0000-0000-000000000002', 'editor@example.com'), ('00000000-0000-0000-0000-000000000003', 'nadie@example.com');
insert into auth.mfa_factors values ('00000000-0000-0000-0000-000000000001', 'verified'), ('00000000-0000-0000-0000-000000000002', 'unverified');
insert into admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-000000000001', 'owner'), ('00000000-0000-0000-0000-000000000002', 'editor');
insert into categories (id, name) values ('tecnologia', 'Tecnología');
insert into products (id, slug, name, description, category_id, asin, status, link_status, verification_method, verified_on, verification_reference) values
  ('10000000-0000-0000-0000-000000000001', 'a', 'A', 'a', 'tecnologia', 'B000000001', 'active', 'resolved', 'link_resolution', current_date, 'prueba'),
  ('10000000-0000-0000-0000-000000000002', 'b', 'B', 'b', 'tecnologia', 'B000000002', 'active', 'pending_review', null, null, null);
insert into creators (id, name) values ('20000000-0000-0000-0000-000000000001', 'Creador');
insert into sources (id, external_chat_id, creator_id, status, authorized_at) values
  ('30000000-0000-0000-0000-000000000001', -1, '20000000-0000-0000-0000-000000000001', 'active', now()),
  ('30000000-0000-0000-0000-000000000002', -2, '20000000-0000-0000-0000-000000000001', 'paused', now());
insert into source_posts (id, source_id, message_id, text, status, last_event_at, last_update_id) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 1, 'uno', 'pending_review', now(), 1),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 2, 'dos', 'pending_review', now(), 2),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', 3, 'tres', 'pending_review', now(), 3);
create function pg_temp.approve(post int, product int, revision int default 1, publish boolean default true, headline text default 'Titular') returns uuid language sql as $$
  select approve_source_post(('40000000-0000-0000-0000-00000000000' || post)::uuid, revision, ('10000000-0000-0000-0000-00000000000' || product)::uuid, 'tecnologia', headline, null, null, publish);
$$;

-- Público y persona sin permiso
set role anon;
select pg_temp.fails('42501', command) from unnest(array['select panel_users()', 'select pg_temp.approve(1, 1)', 'select dismiss_source_post(''40000000-0000-0000-0000-000000000001'', 1, false, null)']) command;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
select pg_temp.fails('42501', command) from unnest(array['select panel_users()', 'select pg_temp.approve(1, 1)', 'select dismiss_source_post(''40000000-0000-0000-0000-000000000001'', 1, false, null)']) command;

-- Con la contraseña correcta y sin el segundo factor, el propietario no es nadie
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
set request.jwt.claim.aal = 'aal1';
select pg_temp.equal('sin segundo factor no es propietario', is_owner(), false);
select pg_temp.equal('ni administra', is_admin(), false);
select pg_temp.equal('ni ve productos sin publicar', (select count(*) from products), 0::bigint);
select pg_temp.fails('42501', 'select panel_users()');
select pg_temp.fails('42501', 'select pg_temp.approve(1, 1)');
set request.jwt.claim.aal = 'aal2';
select pg_temp.equal('con él, sí', is_owner(), true);
select pg_temp.equal('ve las cuentas', (select string_agg(email || ':' || coalesce(role, '-') || ':' || second_factor, ' ') from panel_users()),
  'propietario@example.com:owner:true editor@example.com:editor:false nadie@example.com:-:false');

-- Editor: decide en la cola, pero no ve las cuentas
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select pg_temp.fails('42501', 'select panel_users()');
select pg_temp.fails('P0001', 'select pg_temp.approve(1, 1, 2)');  -- otra revisión
select pg_temp.fails('P0001', 'select pg_temp.approve(1, 2)');     -- enlace sin identificar
select pg_temp.fails('P0001', 'select pg_temp.approve(3, 1)');     -- canal en pausa
select pg_temp.fails('23514', 'select pg_temp.approve(1, 1, 1, true, ''Mira https://example.com'')');
select pg_temp.equal('nada ha cambiado', (select status::text from source_posts where message_id = 1), 'pending_review');
select pg_temp.approve(1, 1);
select pg_temp.equal('crea el chollo', (select status::text || ':' || headline from deals where source_post_id = '40000000-0000-0000-0000-000000000001'), 'published:Titular');
select pg_temp.equal('y sale de la cola', (select status::text from source_posts where message_id = 1), 'processed');
select pg_temp.fails('P0001', 'select pg_temp.approve(1, 1)');     -- ya decidido
select pg_temp.approve(2, 2, 1, false);
select pg_temp.equal('sin publicar queda en pausa', (select status::text from deals where source_post_id = '40000000-0000-0000-0000-000000000002'), 'pending');
select dismiss_source_post('40000000-0000-0000-0000-000000000003', 1, false, ' Repetido ');
select pg_temp.equal('rechaza con motivo', (select status::text || array_to_string(reasons, ',') from source_posts where message_id = 3), 'ignoredRepetido');
select pg_temp.fails('P0001', 'select dismiss_source_post(''40000000-0000-0000-0000-000000000003'', 1, false, null)');
select dismiss_source_post('40000000-0000-0000-0000-000000000001', 1, true, null);
select pg_temp.equal('retirar el mensaje retira su chollo', (select status::text from deals where source_post_id = '40000000-0000-0000-0000-000000000001'), 'unavailable');

-- Si el creador edita, el mismo chollo se corrige y no se duplica
reset role;
update source_posts set status = 'received', revision = 2 where message_id = 2;
set role authenticated;
select pg_temp.fails('P0001', 'select pg_temp.approve(2, 1, 2)');  -- otro producto
select pg_temp.approve(2, 2, 2, false, 'Corregido');
select pg_temp.equal('un solo chollo, corregido', (select string_agg(headline, ',') from deals where source_post_id = '40000000-0000-0000-0000-000000000002'), 'Corregido');
reset role;

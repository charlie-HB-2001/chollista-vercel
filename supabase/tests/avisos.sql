-- Pruebas de la migración 0009: avisos de averías del bot.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into creators (id, name) values ('30000000-0000-0000-0000-000000000001', 'Ana');
insert into sources (id, external_chat_id, channel_name, kind, status, authorized_at, creator_id) values
  ('40000000-0000-0000-0000-000000000001', -7, 'Grupo', 'group', 'active', now(), null),
  ('40000000-0000-0000-0000-000000000002', -8, 'Pendiente', 'group', 'pending', null, null),
  ('40000000-0000-0000-0000-000000000003', -9, 'Canal', 'channel', 'active', now(), '30000000-0000-0000-0000-000000000001');
create function pg_temp.state() returns text language sql as $$ select enabled || ' ' || group_ids::text || ' ' || stuck || ' ' || unknown_links from bot_alert_state() $$;

set role chollista_automation;
select pg_temp.equal('viene desactivado', pg_temp.state(), 'false {-7} 0 0');
select pg_temp.equal('desactivado no envía', claim_bot_alert('cola'), false);
do $$ begin perform 1 from public.bot_alerts; raise exception 'La automatización lee la tabla'; exception when insufficient_privilege then null; end $$;
select report_unknown_link(-7, 'amzn.raro') from generate_series(1, 25);
select report_unknown_link(-8, 'amzn.raro');
reset role;
select pg_temp.equal('se anotan 20 al día como mucho, y solo de grupos autorizados', (select count(*) from automation_logs where source_id = '40000000-0000-0000-0000-000000000001'), 20::bigint);
select pg_temp.equal('solo el servidor', (select distinct message from automation_logs), 'Enlace no reconocido: amzn.raro');

-- Atascado: lleva media hora sin analizar o ha fallado del todo hace poco.
insert into source_posts (source_id, message_id, text, last_event_at, last_update_id, received_at, status, processed_at) values
  ('40000000-0000-0000-0000-000000000003', 1, 'reciente', now(), 1, now(), 'received', null),
  ('40000000-0000-0000-0000-000000000003', 2, 'parado', now(), 1, now() - interval '1 hour', 'received', null),
  ('40000000-0000-0000-0000-000000000003', 3, 'fallido', now(), 1, now() - interval '1 hour', 'failed', now()),
  ('40000000-0000-0000-0000-000000000003', 4, 'fallido antiguo', now(), 1, now() - interval '9 days', 'failed', now() - interval '8 days'),
  ('40000000-0000-0000-0000-000000000003', 5, 'espera a una persona', now(), 1, now() - interval '1 hour', 'pending_review', now());
insert into bot_alerts (enabled) values (true);
set role chollista_automation;
select pg_temp.equal('cuenta lo atascado', pg_temp.state(), 'true {-7} 2 20');
select pg_temp.equal('sin problemas no envía', claim_bot_alert(''), false);
select pg_temp.equal('envía', claim_bot_alert('cola'), true);
select pg_temp.equal('no se repite', claim_bot_alert('cola'), false);
select pg_temp.equal('ni otro distinto enseguida', claim_bot_alert('cola,enlaces'), false);
select pg_temp.equal('los enlaces ya avisados no cuentan otra vez', pg_temp.state(), 'true {-7} 2 0');
reset role;
update bot_alerts set last_sent_at = now() - interval '7 hours';
set role chollista_automation;
select pg_temp.equal('lo mismo espera 24 horas', claim_bot_alert('cola'), false);
select pg_temp.equal('algo nuevo, 6', claim_bot_alert('cola,enlaces'), true);
reset role;
update bot_alerts set last_sent_at = now() - interval '7 hours';
set role chollista_automation;
select pg_temp.equal('si queda uno de los dos, tampoco se repite', claim_bot_alert('enlaces'), false);
reset role;

-- Solo el propietario, y solo encenderlo o apagarlo.
insert into auth.users (id) values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
insert into admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-000000000001', 'owner'), ('00000000-0000-0000-0000-000000000002', 'editor');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select pg_temp.equal('un editor no los ve', (select count(*) from bot_alerts), 0::bigint);
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
insert into bot_alerts (id, enabled) values (true, false) on conflict (id) do update set id = excluded.id, enabled = excluded.enabled;
select pg_temp.equal('el propietario los apaga', (select enabled from bot_alerts), false);
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin insert into public.bot_alerts (enabled) values (true); raise exception 'Un editor activa los avisos'; exception when insufficient_privilege then null; end $$;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin update public.bot_alerts set last_problems = 'x'; raise exception 'El propietario cambia el registro de envíos'; exception when insufficient_privilege then null; end $$;
do $$ begin delete from public.bot_alerts; raise exception 'El propietario borra la fila'; exception when insufficient_privilege then null; end $$;
reset role;

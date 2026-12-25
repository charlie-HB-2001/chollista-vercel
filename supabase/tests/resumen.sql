-- Pruebas de la migración 0012: resumen diario en los grupos.
create function pg_temp.equal(label text, actual anyelement, expected anyelement) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception '%: se esperaba % y ha salido %', label, expected, actual; end if;
end;
$$;
insert into sources (id, external_chat_id, channel_name, kind, status, authorized_at) values
  ('40000000-0000-0000-0000-000000000001', -7, 'Grupo', 'group', 'active', now()),
  ('40000000-0000-0000-0000-000000000002', -8, 'En pausa', 'group', 'paused', now()),
  ('40000000-0000-0000-0000-000000000003', -9, 'Sin activar', 'group', 'active', now());
create function pg_temp.due() returns text language sql as $$ select string_agg(chat_id || ' ' || round(extract(epoch from now() - since) / 3600), ',') from due_group_digests() $$;

set role chollista_automation;
select pg_temp.equal('viene desactivado', pg_temp.due(), null::text);
select pg_temp.equal('desactivado no se envía', claim_group_digest(-7), false);
do $$ begin perform 1 from public.group_digests; raise exception 'La automatización lee la tabla'; exception when insufficient_privilege then null; end $$;
reset role;

insert into group_digests (source_id, enabled) values ('40000000-0000-0000-0000-000000000001', true), ('40000000-0000-0000-0000-000000000002', true), ('40000000-0000-0000-0000-000000000003', false);
set role chollista_automation;
select pg_temp.equal('solo grupos autorizados y activados; el primero cuenta un día', pg_temp.due(), '-7 24');
select pg_temp.equal('en pausa no se envía', claim_group_digest(-8), false);
select pg_temp.equal('se reserva', claim_group_digest(-7), true);
select pg_temp.equal('una sola vez', claim_group_digest(-7), false);
select pg_temp.equal('hoy ya no toca', pg_temp.due(), null::text);
reset role;
update group_digests set last_sent_at = now() - interval '23 hours';
select pg_temp.equal('al día siguiente, desde el último', pg_temp.due(), '-7 23');
update group_digests set last_sent_at = now() - interval '30 days';
select pg_temp.equal('una semana como máximo', pg_temp.due(), '-7 168');

-- Solo el propietario lo ve y lo cambia, y nadie puede cambiar la fecha desde el panel.
select pg_temp.equal('la fecha no se toca desde el panel', has_column_privilege('authenticated', 'group_digests', 'last_sent_at', 'update'), false);
select pg_temp.equal('la web pública no lo lee', has_table_privilege('anon', 'group_digests', 'select'), false);
set role authenticated;
select pg_temp.equal('sin ser propietario no se ve', (select count(*) from group_digests), 0::bigint);
reset role;
select pg_temp.equal('las funciones son solo del bot', has_function_privilege('authenticated', 'due_group_digests()', 'execute') or has_function_privilege('anon', 'claim_group_digest(bigint)', 'execute'), false);

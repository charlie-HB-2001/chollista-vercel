-- Avisos privados por Telegram cuando el bot tiene una avería. Vienen desactivados.
-- No guarda a quién avisar: se pregunta a Telegram quién administra los grupos al enviar cada aviso.
-- No toca los datos que ya hay. La web funciona sin esta migración: el panel dice que falta.
create table public.bot_alerts (
  id boolean primary key default true check (id), -- una sola fila, que se crea al activarlos en el panel
  enabled boolean not null default false,
  last_sent_at timestamptz,
  last_problems text not null default ''
);
alter table public.bot_alerts enable row level security;
revoke all on public.bot_alerts from anon, authenticated;
grant select, insert (id, enabled), update (id, enabled) on public.bot_alerts to authenticated;
create policy "propietario: ver avisos" on public.bot_alerts for select to authenticated using (public.is_owner());
create policy "propietario: crear el ajuste" on public.bot_alerts for insert to authenticated with check (public.is_owner());
create policy "propietario: activar avisos" on public.bot_alerts for update to authenticated using (public.is_owner()) with check (public.is_owner());

-- Lo que hace falta para decidir si hay que avisar. No devuelve ningún mensaje.
create function public.bot_alert_state(out enabled boolean, out group_ids bigint[], out stuck int, out unknown_links int)
language sql stable security definer set search_path = '' as $$
  select coalesce(a.enabled, false),
    array(select s.external_chat_id from public.sources s where s.platform = 'telegram' and s.kind = 'group' and s.status = 'active' order by s.external_chat_id),
    (select count(*)::int from public.source_posts p join public.sources s on s.id = p.source_id where s.status = 'active' and (
      (p.status in ('received', 'processing') and p.received_at < now() - interval '30 minutes')
      or (p.status = 'failed' and p.processed_at > now() - interval '24 hours'))),
    (select count(*)::int from public.automation_logs l where l.message like 'Enlace no reconocido: %'
      and l.created_at > greatest(now() - interval '24 hours', a.last_sent_at))
  from (select true as id) one left join public.bot_alerts a on a.id = one.id;
$$;

-- Reserva el envío, para que dos avisos a la vez no salgan dos veces. Lo ya avisado no se repite en 24 horas,
-- y entre dos avisos con algo nuevo pasan al menos 6.
create function public.claim_bot_alert(p_problems text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.bot_alerts set last_sent_at = now(), last_problems = p_problems
   where enabled and p_problems <> '' and (last_sent_at is null or last_sent_at < now() - case when string_to_array(p_problems, ',') <@ string_to_array(last_problems, ',') then interval '24 hours' else interval '6 hours' end);
  return found;
end;
$$;

-- Un enlace que el bot no ha entendido. Solo se anota el servidor, sin el mensaje ni quién lo envía.
create function public.report_unknown_link(p_chat_id bigint, p_host text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_source uuid;
begin
  select id into v_source from public.sources where platform = 'telegram' and external_chat_id = p_chat_id and kind = 'group' and status = 'active';
  if v_source is null or (select count(*) from public.automation_logs where message like 'Enlace no reconocido: %' and created_at > now() - interval '24 hours') >= 20 then return; end if;
  perform public.log_automation('telegram', 'warning', 'Enlace no reconocido: ' || left(p_host, 100), v_source);
end;
$$;

revoke execute on function public.bot_alert_state(), public.claim_bot_alert(text), public.report_unknown_link(bigint, text) from public, anon, authenticated;
grant execute on function public.bot_alert_state(), public.claim_bot_alert(text), public.report_unknown_link(bigint, text) to chollista_automation;

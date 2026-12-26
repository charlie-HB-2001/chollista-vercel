-- Resumen diario de lo nuevo en los grupos autorizados. Viene desactivado en todos.
-- No toca los datos que ya hay. La web funciona sin esta migración: el panel dice que falta.
create table public.group_digests (
  source_id uuid primary key references public.sources (id), -- la fila se crea al activarlo en el panel
  enabled boolean not null default false,
  last_sent_at timestamptz
);
alter table public.group_digests enable row level security;
revoke all on public.group_digests from anon, authenticated;
grant select, insert (source_id, enabled), update (source_id, enabled) on public.group_digests to authenticated;
create policy "propietario: ver resúmenes" on public.group_digests for select to authenticated using (public.is_owner());
create policy "propietario: crear el ajuste" on public.group_digests for insert to authenticated with check (public.is_owner());
create policy "propietario: activar resúmenes" on public.group_digests for update to authenticated using (public.is_owner()) with check (public.is_owner());

-- Grupos a los que les toca, y desde cuándo contar lo nuevo: desde el último resumen, con una semana como máximo.
create function public.due_group_digests() returns table (chat_id bigint, since timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.external_chat_id, greatest(coalesce(d.last_sent_at, now() - interval '24 hours'), now() - interval '7 days')
  from public.group_digests d join public.sources s on s.id = d.source_id
  where d.enabled and s.platform = 'telegram' and s.kind = 'group' and s.status = 'active'
    and (d.last_sent_at is null or d.last_sent_at < now() - interval '20 hours')
  order by s.external_chat_id;
$$;

-- Reserva el envío, para que dos revisiones a la vez no lo manden dos veces.
create function public.claim_group_digest(p_chat_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.group_digests d set last_sent_at = now() from public.sources s
   where s.id = d.source_id and s.external_chat_id = p_chat_id and d.enabled and s.platform = 'telegram' and s.kind = 'group' and s.status = 'active'
     and (d.last_sent_at is null or d.last_sent_at < now() - interval '20 hours');
  return found;
end;
$$;

revoke execute on function public.due_group_digests(), public.claim_group_digest(bigint) from public, anon, authenticated;
grant execute on function public.due_group_digests(), public.claim_group_digest(bigint) to chollista_automation;

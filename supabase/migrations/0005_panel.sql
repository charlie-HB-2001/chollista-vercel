-- Panel de administración: segundo factor obligatorio, decisiones de la cola en una sola
-- operación y lista de cuentas para el propietario. No borra ni cambia datos.

-- Los permisos del panel exigen haber entrado con el segundo factor (aal2). Así, una contraseña
-- robada no basta, ni siquiera llamando directamente a la API.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admin_users where auth_user_id = (select auth.uid()));
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admin_users where auth_user_id = (select auth.uid()) and role = 'owner');
$$;

-- Aprobar un mensaje: crea su chollo (o corrige el que ya tenía) y lo saca de la cola, o no hace nada.
-- Se ejecuta con los permisos de quien llama, así que valen las políticas de cada tabla.
create function public.approve_source_post(
  p_id uuid, p_revision integer, p_product_id uuid, p_category_id text,
  p_headline text, p_summary text, p_valid_until timestamptz, p_publish boolean
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  post public.source_posts;
  deal public.deals;
  new_status public.deal_status := case when p_publish then 'published' else 'pending' end;
begin
  if not public.is_admin() then raise exception 'Sin permiso' using errcode = 'insufficient_privilege'; end if;
  select * into post from public.source_posts where id = p_id for update;
  if post.id is null then raise exception 'El mensaje no existe' using errcode = 'P0001'; end if;
  if post.revision <> p_revision then raise exception 'El creador ha editado el mensaje. Vuelve a leerlo antes de decidir' using errcode = 'P0001'; end if;
  if post.status not in ('received', 'pending_review', 'failed') then raise exception 'Este mensaje ya no está pendiente' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.sources where id = post.source_id and status = 'active') then
    raise exception 'El canal no está autorizado o está en pausa' using errcode = 'P0001';
  end if;
  if p_publish and not exists (select 1 from public.products where id = p_product_id and status = 'active' and link_status <> 'pending_review') then
    raise exception 'Para publicar, el producto debe estar activo y tener el enlace identificado' using errcode = 'P0001';
  end if;

  select * into deal from public.deals where source_post_id = p_id;
  if deal.id is null then
    insert into public.deals (product_id, category_id, headline, summary, status, published_at, valid_until, source_post_id)
    values (p_product_id, p_category_id, p_headline, p_summary, new_status, case when p_publish then now() end, p_valid_until, p_id)
    returning * into deal;
  elsif deal.product_id <> p_product_id then
    raise exception 'Este mensaje ya tiene un chollo de otro producto' using errcode = 'P0001';
  else
    update public.deals
       set category_id = p_category_id, headline = p_headline, summary = p_summary, status = new_status,
           published_at = case when p_publish then coalesce(published_at, now()) else published_at end, valid_until = p_valid_until
     where id = deal.id;
  end if;
  update public.source_posts set status = 'processed', product_id = p_product_id, processed_at = now() where id = p_id;
  return deal.id;
end;
$$;

-- Rechazar un mensaje, o retirarlo si el creador lo ha borrado. Si ya tenía un chollo, también se retira.
create function public.dismiss_source_post(p_id uuid, p_revision integer, p_removed boolean, p_note text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Sin permiso' using errcode = 'insufficient_privilege'; end if;
  update public.source_posts
     set status = case when p_removed then 'removed'::public.source_post_status else 'ignored' end, processed_at = now(),
         reasons = case when btrim(coalesce(p_note, '')) = '' then reasons else reasons || left(btrim(p_note), 200) end
   where id = p_id and revision = p_revision and status not in ('ignored', 'removed');
  if not found then raise exception 'El mensaje ha cambiado o ya estaba decidido. Vuelve a abrirlo' using errcode = 'P0001'; end if;
  update public.deals set status = case when p_removed then 'unavailable'::public.deal_status else 'rejected' end
   where source_post_id = p_id and status not in ('unavailable', 'rejected');
end;
$$;

-- Cuentas de la web con su acceso. Solo responde al propietario: los correos están en un esquema privado.
create function public.panel_users() returns table (id uuid, email text, role text, second_factor boolean, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Solo para el propietario' using errcode = 'insufficient_privilege'; end if;
  return query
    select u.id, u.email::text, a.role,
           exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status::text = 'verified'),
           u.created_at, u.last_sign_in_at
      from auth.users u left join public.admin_users a on a.auth_user_id = u.id
     order by a.role desc nulls last, u.created_at
     limit 500;
end;
$$;

revoke execute on function public.approve_source_post(uuid, integer, uuid, text, text, text, timestamptz, boolean) from public, anon;
revoke execute on function public.dismiss_source_post(uuid, integer, boolean, text) from public, anon;
revoke execute on function public.panel_users() from public, anon;
grant execute on function public.approve_source_post(uuid, integer, uuid, text, text, text, timestamptz, boolean) to authenticated;
grant execute on function public.dismiss_source_post(uuid, integer, boolean, text) to authenticated;
grant execute on function public.panel_users() to authenticated;

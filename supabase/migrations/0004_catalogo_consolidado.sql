-- Chollista · consolidación del catálogo (no aplicado en ningún proyecto real)
-- 1. Guarda los identificadores que ya usa la web, para poder cargar y comparar el catálogo.
-- 2. Lleva a la base de datos las reglas de src/lib/catalog/validators.ts.
-- 3. Evita borrados en cadena: quitar un producto o un chollo no puede llevarse su historial.
-- 4. Limita al editor: no borra, y no cambia identificadores ni categorías.
-- No borra datos. Si algún dato existente incumple una regla, falla entera y no cambia nada.

-- ───────────── Identificadores de la web ─────────────
-- La web usa textos como «p-tapo-c200» en enlaces internos e iconos. Las relaciones siguen con uuid.

alter table products add column app_id text not null unique default 'p-' || gen_random_uuid() check (app_id ~ '^p-[a-z0-9-]+$');
alter table favorites add column app_id text not null unique default 'fav-' || gen_random_uuid() check (app_id ~ '^fav-[a-z0-9-]+$');
alter table deals add column app_id text not null unique default 'deal-' || gen_random_uuid() check (app_id ~ '^deal-[a-z0-9-]+$');
alter table deal_prices add column app_id text not null unique default 'price-' || gen_random_uuid() check (app_id ~ '^price-[a-z0-9-]+$');

-- ───────────── Fecha de último cambio ─────────────

alter table categories add column updated_at timestamptz not null default now();
alter table favorites add column updated_at timestamptz not null default now();
alter table deals add column updated_at timestamptz not null default now();

-- Se pone sola, salvo que el cambio traiga una fecha propia (al restaurar datos).
create or replace function set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.updated_at is not distinct from old.updated_at then new.updated_at = now(); end if;
  return new;
end;
$$;
create trigger categories_updated_at before update on categories for each row execute function set_updated_at();
create trigger favorites_updated_at before update on favorites for each row execute function set_updated_at();
create trigger deals_updated_at before update on deals for each row execute function set_updated_at();

-- ───────────── Reglas del catálogo ─────────────

-- La comprobación de un enlace se anota por día, sin hora.
alter table products alter column verified_on type date using (verified_on at time zone 'UTC')::date;

alter table categories
  add constraint categories_id_format check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table products
  add constraint products_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint products_text_length check (
    length(btrim(name)) > 0 and length(name) <= 200 and length(btrim(description)) > 0 and length(description) <= 600
    and length(brand) <= 80 and length(subcategory) <= 80 and length(source_reference) <= 200),
  -- Un texto público no lleva enlaces ni códigos de afiliado.
  add constraint products_text_without_links check (
    concat_ws(' ', name, brand, description, subcategory) !~* 'https?://|www\.|amzn\.|amzlink|[?&]tag='),
  add constraint products_link_needs_asin check (asin is not null or link_status = 'pending_review'),
  add constraint products_verification_complete check (num_nulls(verification_method, verified_on, verification_reference) in (0, 3)),
  add constraint products_link_needs_verification check (link_status = 'pending_review' or verification_method is not null),
  add constraint products_verified_by_hand check (link_status <> 'verified' or verification_method = 'manual'),
  add constraint products_source_url_matches_asin check (source_url is null or (asin is not null and right(source_url, 11) = '/' || asin)),
  add constraint products_image_complete check (
    image_url is null or (image_url ~ '^https://' and coalesce(length(btrim(image_alt)), 0) > 0 and image_source is not null)),
  -- Amazon solo permite conservar 24 horas las imágenes de su API.
  add constraint products_image_not_from_api check (image_source <> 'amazon_api');

alter table favorites
  add constraint favorites_published_has_date check (status <> 'published' or published_at is not null),
  add constraint favorites_note_without_links check (editorial_note !~* 'https?://|www\.|amzn\.|amzlink|[?&]tag=');

alter table deals
  add constraint deals_published_has_date check (status <> 'published' or published_at is not null),
  add constraint deals_ends_after_start check (valid_until > published_at),
  add constraint deals_text_without_links check (
    concat_ws(' ', headline, summary, array_to_string(highlights, ' ')) !~* 'https?://|www\.|amzn\.|amzlink|[?&]tag=');

-- Historial de precios: siempre de un producto, y del mismo producto que su chollo.
update deal_prices set product_id = d.product_id from deals d where d.id = deal_id and deal_prices.product_id is null;
alter table deals add constraint deals_id_product_unique unique (id, product_id);
alter table deal_prices
  alter column product_id set not null,
  alter column price set not null,
  alter column reference set not null,
  add constraint deal_prices_positive check (price > 0 and currency = 'EUR'),
  add constraint deal_prices_verified_by_hand check ((source = 'manual_verified') = (verified_at is not null)),
  add constraint deal_prices_reference_length check (length(btrim(reference)) > 0 and length(reference) <= 200),
  add constraint deal_prices_rating check (num_nulls(rating_value, rating_count) in (0, 2) and rating_value between 0 and 5 and rating_count >= 0),
  -- El descuento se calcula al mostrarlo: guardarlo permitiría que contradijera a los precios.
  add constraint deal_prices_discount_not_stored check (discount_percent is null);

-- Enlaces de afiliado: solo fichas de amazon.es y con la etiqueta que consta en la fila.
-- La web los construye desde el ASIN. Esta tabla es para enlaces con seguimiento propio.
alter table affiliate_links
  add constraint affiliate_links_tag_format check (associates_tag ~ '^[a-z0-9-]+-21$'),
  add constraint affiliate_links_status check (status in ('active', 'archived')),
  add constraint affiliate_links_own_url check (
    url ~ '^https://www\.amazon\.es/dp/[A-Z0-9]{10}\?tag=[a-z0-9-]+$' and split_part(url, '?tag=', 2) = associates_tag);
create unique index affiliate_links_one_active on affiliate_links (product_id, associates_tag) where status = 'active';

-- ───────────── Sin borrados en cadena ─────────────

alter table favorites
  drop constraint favorites_product_id_fkey,
  add constraint favorites_product_id_fkey foreign key (product_id) references products (id) on delete restrict;
alter table affiliate_links
  drop constraint affiliate_links_product_id_fkey,
  add constraint affiliate_links_product_id_fkey foreign key (product_id) references products (id) on delete restrict;
alter table deal_prices
  drop constraint deal_prices_deal_id_fkey,
  add constraint deal_prices_deal_id_fkey foreign key (deal_id, product_id) references deals (id, product_id) on delete restrict;

-- Siempre queda un propietario: sin él nadie podría dar accesos.
create function keep_one_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admin_users where role = 'owner') then
    raise exception 'Tiene que quedar al menos un propietario' using errcode = 'check_violation';
  end if;
  return null;
end;
$$;
create trigger admin_users_keep_owner after update or delete on admin_users for each statement execute function keep_one_owner();
revoke execute on function set_updated_at(), keep_one_owner() from public, anon, authenticated;

-- ───────────── Índices de las relaciones ─────────────

create index deals_product_idx on deals (product_id);
create index deals_category_idx on deals (category_id);
create index favorites_category_idx on favorites (category_id);
create index affiliate_links_product_idx on affiliate_links (product_id);
create index automation_logs_source_idx on automation_logs (source_id);
create index automation_logs_post_idx on automation_logs (source_post_id);

-- ───────────── Lectura pública ─────────────
-- El público ve un producto si está en Favoritos o ha llegado a ser chollo, igual que en la web:
-- su ficha sigue funcionando cuando la oferta caduca, y uno preparado sin publicar no se ve.
-- La función está en un esquema que la API no expone.

create schema private;
revoke all on schema private from public;
grant usage on schema private to anon;

create function private.product_is_listed(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.favorites where product_id = p_id and status = 'published')
      or exists (select 1 from public.deals where product_id = p_id and status in ('published', 'expired', 'unavailable'));
$$;
revoke execute on function private.product_is_listed(uuid) from public;
grant execute on function private.product_is_listed(uuid) to anon;

alter policy "publico: productos" on products using (status = 'active' and private.product_is_listed(id));

grant select (app_id) on products to anon;
grant select (app_id) on favorites to anon;
grant select (app_id) on deals to anon;

-- ───────────── Permisos del panel ─────────────
-- El editor crea y corrige, pero no borra: para retirar algo se cambia su estado.
-- Borrar queda para el propietario, y solo si nada depende del registro.

do $$
declare t text;
begin
  foreach t in array array['products', 'favorites', 'deals', 'categories'] loop
    execute format('drop policy %I on %I', case t when 'products' then 'panel: productos' when 'favorites' then 'panel: favoritos'
                                                  when 'deals' then 'panel: chollos' else 'panel: categorias' end, t);
    execute format('create policy "panel: leer" on %I for select to authenticated using ((select is_admin()))', t);
    execute format('create policy "panel: editar" on %I for update to authenticated using ((select is_admin())) with check ((select is_admin()))', t);
    execute format('create policy "propietario: borrar" on %I for delete to authenticated using ((select is_owner()))', t);
    -- Las categorías forman parte de las direcciones de la web: solo las crea el propietario.
    execute format('create policy %I on %I for insert to authenticated with check ((select %I()))',
      case t when 'categories' then 'propietario: crear' else 'panel: crear' end, t, case t when 'categories' then 'is_owner' else 'is_admin' end);
  end loop;

  -- Una sola política de lectura por tabla. La del panel ya incluye al propietario.
  foreach t in array array['sources', 'affiliate_links'] loop
    execute format('drop policy %I on %I', case t when 'sources' then 'propietario: canales' else 'propietario: enlaces' end, t);
    execute format('create policy "propietario: crear" on %I for insert to authenticated with check ((select is_owner()))', t);
    execute format('create policy "propietario: editar" on %I for update to authenticated using ((select is_owner())) with check ((select is_owner()))', t);
    execute format('create policy "propietario: borrar" on %I for delete to authenticated using ((select is_owner()))', t);
  end loop;
end;
$$;

-- Los identificadores y las fechas de alta no se cambian desde el panel, ni el contenido de un mensaje recibido.
revoke update on categories, products, favorites, deals, source_posts from authenticated;
grant update (name, description, sort_order, is_active) on categories to authenticated;
grant update (slug, name, brand, description, category_id, subcategory, asin, link_status, review_notes, image_url, image_alt, image_source,
  keywords, status, source_type, source_reference, source_url, verification_method, verified_on, verification_reference) on products to authenticated;
grant update (category_id, editorial_note, featured, sort_order, status, published_at) on favorites to authenticated;
grant update (category_id, headline, summary, highlights, status, published_at, valid_until, source_reference) on deals to authenticated;
grant update (status, reasons, product_id, processed_at) on source_posts to authenticated;

-- Las tablas que se creen más adelante no quedan abiertas a la API por defecto.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- Inventario de permisos. Si una migración abre algo por descuido, esta prueba lo dice.
do $$
declare found text;
begin
  select string_agg(relname, ', ') into found from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity;
  if found is not null then raise exception 'Tablas sin RLS: %', found; end if;

  select string_agg(relname, ', ') into found from pg_class where relnamespace = 'public'::regnamespace and relkind in ('v', 'm');
  if found is not null then raise exception 'Vistas en el esquema público, que podrían saltarse RLS: %', found; end if;

  -- El público solo tiene lectura, por columnas, de cuatro tablas.
  select string_agg(relname || ' (' || p || ')', ', ') into found
    from pg_class, unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger']) p
   where relnamespace = 'public'::regnamespace and relkind = 'r' and has_table_privilege('anon', pg_class.oid, p);
  if found is not null then raise exception 'El público tiene permiso sobre tablas completas: %', found; end if;
  select string_agg(table_name || '.' || column_name, ' ' order by table_name, column_name) into found
    from information_schema.column_privileges where grantee in ('anon', 'PUBLIC') and table_schema = 'public';
  if found is distinct from 'categories.description categories.id categories.is_active categories.name categories.sort_order '
    'deals.app_id deals.category_id deals.headline deals.highlights deals.id deals.product_id deals.published_at deals.status deals.summary deals.valid_until '
    'favorites.app_id favorites.category_id favorites.editorial_note favorites.featured favorites.id favorites.origin favorites.product_id favorites.published_at favorites.sort_order favorites.status '
    'products.affiliate_url products.app_id products.asin products.brand products.category_id products.description products.id products.image_alt products.image_source products.image_url products.keywords products.link_status products.name products.slug products.status products.store products.subcategory'
  then raise exception 'Han cambiado las columnas públicas: %', found; end if;

  select string_agg(oid::regprocedure::text, ', ') into found from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'execute');
  if found is not null then raise exception 'Funciones que puede ejecutar el público: %', found; end if;
  select string_agg(oid::regprocedure::text, ', ' order by proname) into found from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', oid, 'execute');
  if found is distinct from 'approve_source_post(uuid,integer,uuid,text,text,text,timestamp with time zone,boolean), dismiss_source_post(uuid,integer,boolean,text), is_admin(), is_owner(), panel_users()' then raise exception 'Funciones que puede ejecutar una persona con sesión: %', found; end if;

  select string_agg(oid::regprocedure::text, ', ') into found from pg_proc
   where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and not coalesce(proconfig::text like '%search_path=%', false);
  if found is not null then raise exception 'Funciones sin search_path fijo: %', found; end if;

  select string_agg(c.conrelid::regclass || '.' || c.conname, ', ') into found from pg_constraint c
   where c.contype = 'f' and c.connamespace = 'public'::regnamespace
     and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]
                       and (i.indpred is null or pg_get_expr(i.indpred, i.indrelid) like '(% IS NOT NULL)'));
  if found is not null then raise exception 'Relaciones sin índice: %', found; end if;

  select string_agg(conrelid::regclass || '.' || conname, ', ') into found from pg_constraint
   where contype = 'f' and connamespace = 'public'::regnamespace and confdeltype = 'c' and conrelid <> 'admin_users'::regclass;
  if found is not null then raise exception 'Relaciones que borran en cadena: %', found; end if;
end;
$$;

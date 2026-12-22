-- Carga el catálogo de la web en una base de datos con las migraciones 0001 a 0004.
-- No ejecutes esta plantilla: «npm run db:export» genera el archivo completo, carga.sql.
--
-- Todo o nada: si algo no cuadra, no se guarda ningún registro.
-- No sobrescribe: lo que ya exista con el mismo identificador se deja como está,
-- así que se puede ejecutar dos veces sin duplicar.
do $carga$
declare
  c jsonb := $catalogo${{CATALOGO}}$catalogo$;
  mal text;
begin
  perform set_config('TimeZone', 'UTC', true);

  insert into public.categories (id, name, description, sort_order)
  select id, name, description, "sortOrder"
    from jsonb_to_recordset(c -> 'categories') as r (id text, name text, description text, "sortOrder" int)
  on conflict (id) do nothing;

  insert into public.products (app_id, slug, name, brand, description, category_id, subcategory, asin, link_status, review_notes, status, keywords,
    image_url, image_alt, image_source, source_type, source_reference, source_url,
    verification_method, verified_on, verification_reference, created_at, updated_at)
  select id, slug, name, brand, description, "categoryId", subcategory, asin, "linkStatus"::public.link_status, "reviewNotes", status::public.product_status,
    array(select jsonb_array_elements_text(keywords)),
    image ->> 'src', image ->> 'alt', image ->> 'source', source ->> 'type', source ->> 'reference', source ->> 'url',
    verification ->> 'method', (verification ->> 'checkedAt')::date, verification ->> 'reference', "createdAt", "updatedAt"
    from jsonb_to_recordset(c -> 'products') as r (id text, slug text, name text, brand text, description text, "categoryId" text, subcategory text, asin text,
      "linkStatus" text, "reviewNotes" text, status text, keywords jsonb, image jsonb, source jsonb, verification jsonb, "createdAt" timestamptz, "updatedAt" timestamptz)
  on conflict (app_id) do nothing;

  insert into public.favorites (app_id, product_id, category_id, editorial_note, featured, sort_order, status, published_at)
  select r.id, p.id, r."categoryId", r."editorialNote", r.featured, r."sortOrder", r.status::public.publication_status, r."publishedAt"
    from jsonb_to_recordset(c -> 'favorites') as r (id text, "productId" text, "categoryId" text, "editorialNote" text, featured boolean, "sortOrder" int, status text, "publishedAt" timestamptz)
    left join public.products p on p.app_id = r."productId" -- si falta el producto, la carga se detiene
  on conflict (app_id) do nothing;

  insert into public.deals (app_id, product_id, category_id, headline, summary, highlights, status, published_at, valid_until, source_reference)
  select r.id, p.id, r."categoryId", r.headline, r.summary, array(select jsonb_array_elements_text(r.highlights)),
    r.status::public.deal_status, r."publishedAt", r."validUntil", r."sourceReference"
    from jsonb_to_recordset(c -> 'deals') as r (id text, "productId" text, "categoryId" text, headline text, summary text, highlights jsonb, status text,
      "publishedAt" timestamptz, "validUntil" timestamptz, "sourceReference" text)
    left join public.products p on p.app_id = r."productId"
  on conflict (app_id) do nothing;

  -- La valoración de un chollo se guarda con el precio que se vio en el mismo momento.
  insert into public.deal_prices (app_id, product_id, deal_id, currency, price, previous_price, rating_value, rating_count, source, reference, observed_at, verified_at)
  select r.id, p.id, d.id, r.currency, r.price, r."previousPrice", (v.rating ->> 'value')::numeric, (v.rating ->> 'count')::int,
    r.source::public.price_source, r.reference, r."observedAt", r."verifiedAt"
    from jsonb_to_recordset(c -> 'prices') as r (id text, "productId" text, "dealId" text, currency text, price numeric, "previousPrice" numeric,
      source text, reference text, "observedAt" timestamptz, "verifiedAt" timestamptz)
    left join public.products p on p.app_id = r."productId"
    left join public.deals d on d.app_id = r."dealId"
    left join jsonb_to_recordset(c -> 'deals') as v (id text, rating jsonb)
      on v.id = r."dealId" and (v.rating ->> 'observedAt')::timestamptz = r."observedAt"
  on conflict (app_id) do nothing;

  -- Comprobación final: cada producto con su ASIN, y todos los demás registros presentes.
  select string_agg(r.id, ', ') into mal
    from jsonb_to_recordset(c -> 'products') as r (id text, slug text, asin text)
    left join public.products p on p.app_id = r.id and p.slug = r.slug and p.asin is not distinct from r.asin
   where p.id is null;
  if mal is not null then raise exception 'Productos que faltan o tienen otro ASIN o dirección: %', mal; end if;
  if exists (select r ->> 'id' from jsonb_array_elements(c -> 'favorites') r except select app_id from public.favorites)
     or exists (select r ->> 'id' from jsonb_array_elements(c -> 'deals') r except select app_id from public.deals)
     or exists (select r ->> 'id' from jsonb_array_elements(c -> 'prices') r except select app_id from public.deal_prices)
  then raise exception 'Faltan favoritos, chollos o precios'; end if;
end;
$carga$;

select (select count(*) from public.categories) as categorias, (select count(*) from public.products) as productos,
  (select count(asin) from public.products) as con_asin, (select count(*) from public.favorites) as favoritos,
  (select count(*) from public.deals) as chollos, (select count(*) from public.deal_prices) as precios;

-- Chollista · esquema inicial (borrador para la fase 2)
-- Refleja los tipos de src/lib/types.ts. No contiene credenciales.
-- Fechas en UTC (timestamptz); la web las presenta en Europe/Madrid.

create extension if not exists "pgcrypto";

-- Estados
create type product_status as enum ('active', 'archived', 'unavailable', 'pending_review', 'rejected');
create type link_status as enum ('verified', 'resolved', 'pending_review');
create type publication_status as enum ('draft', 'published', 'archived');
create type deal_status as enum ('pending', 'published', 'expired', 'unavailable', 'rejected');
create type price_source as enum ('source_document', 'amazon_api', 'manual_verified');

-- Categorías
create table categories (
  id text primary key,                 -- p. ej. 'tecnologia'
  name text not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true
);

-- Ficha canónica de producto (una por producto / ASIN)
create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  description text not null,
  category_id text not null references categories(id) on delete restrict,
  asin text check (asin ~ '^[A-Z0-9]{10}$'),
  link_status link_status not null default 'pending_review',
  review_notes text,
  image_url text,
  image_alt text,
  image_source text check (image_source in ('amazon_api', 'sitestripe', 'own', 'brand')),
  keywords text[] not null default '{}',
  status product_status not null default 'pending_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index products_asin_unique on products (asin) where asin is not null;
create index products_category_idx on products (category_id);

-- Publicación editorial en Favoritos (sin precios)
create table favorites (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  category_id text not null references categories(id) on delete restrict,
  editorial_note text,
  featured boolean not null default false,
  sort_order int not null default 0,
  status publication_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id)
);

-- Publicación temporal en Chollos
create table deals (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete restrict,
  category_id text not null references categories(id) on delete restrict,
  headline text not null,
  summary text,
  highlights text[] not null default '{}',
  status deal_status not null default 'pending',
  published_at timestamptz,
  valid_until timestamptz,
  source_reference text,
  created_at timestamptz not null default now()
);
create index deals_status_idx on deals (status);
create index deals_published_idx on deals (published_at desc);

-- Histórico de precios de cada chollo (el último es el vigente)
create table deal_prices (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  currency char(3) not null default 'EUR',
  price numeric(10,2),
  previous_price numeric(10,2),
  discount_percent smallint check (discount_percent between 0 and 100),
  rating_value numeric(2,1),
  rating_count int,
  source price_source not null,
  observed_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index deal_prices_deal_idx on deal_prices (deal_id, observed_at desc);

-- Enlaces de afiliado propios
create table affiliate_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  associates_tag text not null,
  tracking_id text,
  url text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- Administradores (vinculados a Supabase Auth)
create table admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,
  role text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

-- Seguridad: lectura pública solo de lo publicado; escritura solo administradores.
alter table categories enable row level security;
alter table products enable row level security;
alter table favorites enable row level security;
alter table deals enable row level security;
alter table deal_prices enable row level security;
alter table affiliate_links enable row level security;
alter table admin_users enable row level security;

create function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where auth_user_id = auth.uid());
$$;

create policy "public read categories" on categories for select using (is_active);
create policy "public read products" on products for select using (status in ('active', 'pending_review'));
create policy "public read favorites" on favorites for select using (status = 'published');
create policy "public read deals" on deals for select using (status = 'published');
create policy "public read deal prices" on deal_prices for select
  using (exists (select 1 from deals d where d.id = deal_id and d.status = 'published'));

create policy "admin all categories" on categories for all using (is_admin()) with check (is_admin());
create policy "admin all products" on products for all using (is_admin()) with check (is_admin());
create policy "admin all favorites" on favorites for all using (is_admin()) with check (is_admin());
create policy "admin all deals" on deals for all using (is_admin()) with check (is_admin());
create policy "admin all deal prices" on deal_prices for all using (is_admin()) with check (is_admin());
create policy "admin all affiliate links" on affiliate_links for all using (is_admin()) with check (is_admin());
create policy "admin read admins" on admin_users for select using (is_admin());

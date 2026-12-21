-- Chollista · catálogo y calidad de datos (borrador, no aplicado en ningún proyecto)
-- Añade los campos de src/lib/types.ts. No borra ni modifica datos existentes.

alter type deal_status add value if not exists 'pending_review';

-- Procedencia y verificación de cada ficha
alter table products
  add column subcategory text,
  add column source_type text check (source_type in ('favorites_list', 'deals_document', 'import')),
  add column source_reference text,
  add column source_url text check (source_url ~ '^https://www\.amazon\.es/[^?#]+$'),
  add column verification_method text check (verification_method in ('link_resolution', 'manual')),
  add column verified_on timestamptz,
  add column verification_reference text;

-- El historial admite precios de productos que todavía no tienen un chollo.
alter table deal_prices
  add column product_id uuid references products(id) on delete restrict,
  add column reference text,
  alter column deal_id drop not null,
  add constraint deal_prices_owner check (deal_id is not null or product_id is not null),
  -- Las normas de Amazon solo permiten conservar 24 horas los precios de su API.
  add constraint deal_prices_not_from_api check (source <> 'amazon_api') not valid,
  add constraint deal_prices_previous check (previous_price is null or previous_price > price) not valid;
create index deal_prices_product_idx on deal_prices (product_id, observed_at desc);

create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger products_updated_at before update on products for each row execute function set_updated_at();

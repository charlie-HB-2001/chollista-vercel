-- Saca el catálogo de la base de datos en el mismo formato que «npm run db:export». Solo lee.
-- Guarda el resultado en un archivo y compáralo con la web: npm run db:compare -- archivo.json
select jsonb_build_object(
  'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description, 'sortOrder', sort_order)), '[]') from public.categories),
  'products', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', app_id, 'slug', slug, 'name', name, 'brand', brand, 'description', description, 'categoryId', category_id, 'subcategory', subcategory,
      'asin', asin, 'linkStatus', link_status, 'reviewNotes', review_notes, 'status', status, 'keywords', keywords,
      'image', case when image_url is not null then jsonb_build_object('src', image_url, 'alt', image_alt, 'source', image_source) end,
      'source', jsonb_build_object('type', source_type, 'reference', source_reference, 'url', source_url),
      'verification', case when verification_method is not null then jsonb_build_object('method', verification_method, 'checkedAt', verified_on, 'reference', verification_reference) end,
      'createdAt', created_at, 'updatedAt', updated_at)), '[]') from public.products),
  'favorites', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', f.app_id, 'productId', p.app_id, 'categoryId', f.category_id, 'editorialNote', f.editorial_note, 'sortOrder', f.sort_order,
      'publishedAt', f.published_at, 'status', f.status, 'featured', f.featured)), '[]') from public.favorites f join public.products p on p.id = f.product_id),
  'deals', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', d.app_id, 'productId', p.app_id, 'categoryId', d.category_id, 'headline', d.headline, 'summary', d.summary, 'highlights', d.highlights,
      'rating', (select jsonb_build_object('value', r.rating_value, 'count', r.rating_count, 'source', r.source, 'observedAt', r.observed_at, 'verifiedAt', r.verified_at)
                   from public.deal_prices r where r.deal_id = d.id and r.rating_value is not null order by r.observed_at desc limit 1),
      'publishedAt', d.published_at, 'validUntil', d.valid_until, 'status', d.status, 'sourceReference', d.source_reference)), '[]')
    from public.deals d join public.products p on p.id = d.product_id),
  'prices', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.app_id, 'productId', p.app_id, 'dealId', d.app_id, 'currency', r.currency, 'price', r.price, 'previousPrice', r.previous_price,
      'source', r.source, 'reference', r.reference, 'observedAt', r.observed_at, 'verifiedAt', r.verified_at)), '[]')
    from public.deal_prices r join public.products p on p.id = r.product_id left join public.deals d on d.id = r.deal_id)
) as catalogo;

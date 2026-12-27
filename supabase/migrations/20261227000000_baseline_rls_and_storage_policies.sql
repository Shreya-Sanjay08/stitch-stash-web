-- Baseline: the Row Level Security and storage policies as they stand in the
-- live Supabase project before hardening (snapshot taken 2026-12-27).
--
-- This file RECORDS the current state so it is versioned and reviewable. It is
-- reconstructed from the policy listing exported from the Supabase dashboard,
-- not from a `supabase db dump`. Running it on the live project should change
-- nothing. The hardening migration that follows replaces the write policies.
--
-- Known weakness captured here on purpose: every write policy accepts ANY
-- authenticated user (using / with check true), not just the owner.

-- ---------------------------------------------------------------------------
-- public.products
-- ---------------------------------------------------------------------------

alter table public.products enable row level security;

drop policy if exists "Allow public read access" on public.products;
create policy "Allow public read access"
  on public.products
  for select
  to public
  using (true);

drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products"
  on public.products
  for insert
  to authenticated
  with check (true);

drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products"
  on public.products
  for delete
  to authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- storage.objects (bucket: product-images)
-- ---------------------------------------------------------------------------

drop policy if exists "Public Bucket Select" on storage.objects;
create policy "Public Bucket Select"
  on storage.objects
  for select
  to public
  using (bucket_id = 'product-images');

drop policy if exists "Admin can upload images" on storage.objects;
create policy "Admin can upload images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Admin can delete images" on storage.objects;
create policy "Admin can delete images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images');

-- ---------------------------------------------------------------------------
-- storage.buckets: product-images
-- Current state: public, no size limit, no MIME restriction.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, null, null)
on conflict (id) do nothing;

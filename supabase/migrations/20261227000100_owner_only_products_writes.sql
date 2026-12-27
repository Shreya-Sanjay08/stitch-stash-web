-- Restrict writes on public.products to the owner's account.
--
-- Before: any authenticated user could insert, update and delete products
-- (using / with check true). Now only the single admin user may.
-- Public read access is unchanged.
--
-- Rollback: re-run 20261227000000_baseline_rls_and_storage_policies.sql.

drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products"
  on public.products
  for insert
  to authenticated
  with check (auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid);

drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products"
  on public.products
  for update
  to authenticated
  using (auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid)
  with check (auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid);

drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products"
  on public.products
  for delete
  to authenticated
  using (auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid);

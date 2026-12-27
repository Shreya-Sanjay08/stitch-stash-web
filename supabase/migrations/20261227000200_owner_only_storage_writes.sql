-- Restrict uploads and deletes in the product-images bucket to the owner's
-- account.
--
-- Before: any authenticated user could upload to and delete from the bucket.
-- Now only the single admin user may. Public read is unchanged. No UPDATE
-- policy is added: the app never overwrites a file (every upload gets a fresh
-- random name).
--
-- Rollback: re-run 20261227000000_baseline_rls_and_storage_policies.sql.

drop policy if exists "Admin can upload images" on storage.objects;
create policy "Admin can upload images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid
  );

drop policy if exists "Admin can delete images" on storage.objects;
create policy "Admin can delete images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and auth.uid() = '5c2607ee-ee6a-40cb-bad3-1a3ec2e0064b'::uuid
  );

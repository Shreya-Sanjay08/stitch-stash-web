-- Enforce a size limit and an allowed-type list on the product-images bucket.
--
-- Before: no limit and no MIME restriction, so any file of any size or type
-- could be uploaded (client-side `accept="image/*"` is trivially bypassed).
-- Now Storage itself refuses anything over 10 MB or not JPEG, PNG, WebP or GIF.
-- Files already in the bucket are not touched.
--
-- Keep in step with MAX_IMAGE_BYTES / ALLOWED_IMAGE_TYPES in lib/storage.ts.
--
-- Rollback:
--   update storage.buckets
--      set file_size_limit = null, allowed_mime_types = null
--    where id = 'product-images';

update storage.buckets
   set file_size_limit    = 10485760, -- 10 MB
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
 where id = 'product-images';

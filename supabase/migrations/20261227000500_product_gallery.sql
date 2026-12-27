-- Several images per product, and a "From AED X" price for products that have
-- size or finish options.
--
--   extra_image_urls  images after the cover (image_url stays the cover and
--                     first slide). At most 5, so 6 images in total.
--   price_from        true shows the price as "From AED X".
--
-- Existing rows get an empty array and false, so they keep working unchanged.
-- Row Level Security is not touched: the owner-only write policies already
-- cover every column of public.products.
--
-- Safe to re-run.
--
-- Rollback (deploy the previous app version first; this discards the extra
-- image links and the price_from flags, but not the files in storage):
--   alter table public.products
--     drop constraint if exists products_extra_images_max,
--     drop column if exists extra_image_urls,
--     drop column if exists price_from;

alter table public.products
  add column if not exists extra_image_urls text[] not null default '{}',
  add column if not exists price_from boolean not null default false;

-- array_length is null for an empty array, hence the "is null" branch.
alter table public.products
  drop constraint if exists products_extra_images_max;

alter table public.products
  add constraint products_extra_images_max
    check (array_length(extra_image_urls, 1) is null or array_length(extra_image_urls, 1) <= 5);

-- Database-side validation for public.products, so a direct API call cannot
-- store what the admin form would refuse (the browser is not a trust boundary).
--
--   price_aed    > 0
--   title        1..120 characters after trimming
--   description  null, or at most 1000 characters
--   status       'available' or 'sold_out'
--
-- Limits match lib/productForm.ts (MAX_TITLE, MAX_DESCRIPTION) and lib/types.ts.
--
-- Each constraint is added NOT VALID first (enforced on every new write at
-- once, without scanning old rows) and then VALIDATEd against existing rows.
-- If existing data breaks a rule, VALIDATE fails with the constraint's name;
-- fix or delete the offending row and re-run. To look first:
--
--   select id, title, price_aed, status from public.products
--    where price_aed is null or price_aed <= 0
--       or char_length(btrim(title)) not between 1 and 120
--       or char_length(description) > 1000
--       or status not in ('available', 'sold_out');
--
-- Rollback:
--   alter table public.products
--     drop constraint products_price_positive,
--     drop constraint products_title_length,
--     drop constraint products_description_length,
--     drop constraint products_status_known;

alter table public.products
  add constraint products_price_positive
    check (price_aed > 0) not valid,
  add constraint products_title_length
    check (char_length(btrim(title)) between 1 and 120) not valid,
  add constraint products_description_length
    check (description is null or char_length(description) <= 1000) not valid,
  add constraint products_status_known
    check (status in ('available', 'sold_out')) not valid;

alter table public.products validate constraint products_price_positive;
alter table public.products validate constraint products_title_length;
alter table public.products validate constraint products_description_length;
alter table public.products validate constraint products_status_known;

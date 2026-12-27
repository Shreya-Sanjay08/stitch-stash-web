# Stitch Stash

A custom-built storefront and inventory dashboard for **Stitch Stash**, a handcrafted crochet brand based in the UAE. The owner has 10+ years of artisan experience and 1,000+ custom pieces made.

The site deliberately has **no shopping cart or checkout**. Each piece is handmade or one-of-a-kind, so customers enquire directly through Instagram DM or email, keeping the process personal.

## Features

**Storefront (public)**
- Product grid pulled live from Supabase, with prices in AED ("From AED X" for pieces with size or finish options)
- Up to 6 photos per product in a carousel: arrows, dots, swipe and arrow keys, with later photos loaded only when viewed
- Real-time search across titles and descriptions
- Filter buttons (All Creations / Available Now)
- Sold-out items are dimmed with a "Sold Out" overlay and a disabled button
- Loading skeletons and an empty state when nothing matches
- A friendly message with a retry button (and an Instagram link) if products fail to load

**Admin dashboard (`/admin`, owner only)**
- Email and password login at `/login`, with no public sign-up
- Add products with up to 6 images uploaded to Supabase Storage (uploads get random filenames so they never collide); the first is the cover
- Change a product's status from a dropdown
- Delete products, along with their image files
- Edit existing products (title, description, price, "Price starts from", and add, remove or reorder images; removed files are deleted from storage)
- Sign out button

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.3.8 (App Router) |
| UI | React 18.3.1, Tailwind CSS 3.4 |
| Language | TypeScript |
| Database, auth, storage | Supabase (PostgreSQL, Supabase Auth, Storage) |
| Session handling | `@supabase/ssr` (cookie-based sessions) |
| Hosting | Vercel (frontend, plus the keep-alive cron), Supabase Cloud (backend) |

## How the admin area is secured

Two independent locks protect the dashboard:

1. **Route guard.** `proxy.ts` (the Next.js 16 name for middleware) checks the signed-in user on every request to `/admin` and redirects to `/login` if there isn't one. It uses `getUser()`, which verifies the session with Supabase rather than trusting the cookie. `app/admin/layout.tsx` repeats the check on the server as a second lock.
2. **Database rules.** Row Level Security on the `products` table and the `product-images` storage bucket lets the public **read** only. Insert, update and delete (and image upload and delete) are limited to **the owner's user ID**, not to any signed-in user, so a second account in the same Supabase project still cannot write. The policies are in [`supabase/migrations/`](#migrations).

Public sign-ups are disabled in Supabase. The single admin account is created manually in the Supabase dashboard.

## Project structure

```
app/
  page.tsx            Public storefront
  layout.tsx          Root layout
  globals.css
  admin/
    layout.tsx        Server-side auth check
    page.tsx          Inventory manager
  login/
    layout.tsx
    page.tsx          Login form
lib/
  supabaseClient.ts   Browser Supabase client
  supabase/server.ts  Server Supabase client
  types.ts            Product type
proxy.ts              Route guard for /admin and /login
next.config.ts        Security headers (CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy, ...)
supabase/migrations/  SQL for the database policies, bucket limits and constraints
e2e/                  Playwright browser and security tests
tests/                Vitest unit and component tests
```

## Database

Table `public.products`:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key, `gen_random_uuid()` |
| `title` | text | |
| `description` | text | |
| `price_aed` | numeric | |
| `image_url` | text | Cover image: public link in the `product-images` bucket |
| `extra_image_urls` | text[] | Images after the cover, at most 5. Defaults to `{}` |
| `price_from` | boolean | Show the price as "From AED X". Defaults to `false` |
| `status` | text | `available` or `sold_out` |
| `created_at` | timestamptz | Defaults to `now()` |

Constraints on `products`: `price_aed > 0`, a title of 1 to 120 characters, a description of at most 1000 characters, `status` of `available` or `sold_out`, and at most 5 `extra_image_urls`.

Row Level Security policies:

- `products`: public `SELECT`; `INSERT`, `UPDATE` and `DELETE` only for the owner (`auth.uid()` equals the owner's user ID)
- `storage.objects` (bucket `product-images`): public `SELECT`; `INSERT` and `DELETE` only for the owner

The `product-images` bucket is public for reading, with a 10 MB size limit and only JPEG, PNG, WebP and GIF allowed (no HEIC).

### Migrations

The SQL lives in `supabase/migrations/` so the database rules are versioned alongside the code. There is no migration runner: the files are **applied by hand**, in filename order, by pasting each one into the Supabase **SQL Editor**.

| File | What it does |
| --- | --- |
| `20261227000000_baseline_rls_and_storage_policies.sql` | A record of the original policies (any signed-in user could write). Reference only; do not run it on a hardened project. Re-running it is also the way to roll the policy changes back. |
| `20261227000100_owner_only_products_writes.sql` | Restricts `products` writes to the owner |
| `20261227000200_owner_only_storage_writes.sql` | Restricts `product-images` uploads and deletes to the owner |
| `20261227000300_bucket_limits.sql` | 10 MB limit and the image-type allow-list on the bucket |
| `20261227000400_products_check_constraints.sql` | The `CHECK` constraints on price, title, description and status |
| `20261227000500_product_gallery.sql` | Adds `extra_image_urls` (with its limit of 5) and `price_from`. Safe to re-run |

The owner's user ID is written into the two `owner_only_*` files. For a new Supabase project, find the admin's ID under **Authentication > Users** and replace it in both files before running them. Each file's header explains how to roll it back.

## Getting started

**Prerequisites:** Node.js 20 or newer, and a Supabase project with the `products` table and a public `product-images` bucket.

```bash
git clone https://github.com/Shreya-Sanjay08/stitch-stash-web.git
cd stitch-stash-web
npm install
```

Create a `.env.local` file in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Run the dev server:

```bash
npm run dev
```

Then open http://localhost:3000. Never commit `.env.local`; it is already in `.gitignore`.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` and Vercel | Required. The app, the cron route and the security headers all read the project URL, and the build fails without it. |
| `CRON_SECRET` | Vercel project settings only (not in the repo) | Required for the keep-alive cron (below). |
| `E2E_NONOWNER_EMAIL`, `E2E_NONOWNER_PASSWORD` | `.env.local` only | Optional. A second, throwaway Supabase user for the end-to-end tests (see [Testing](#testing)). |

### Keeping the free Supabase project awake

A free Supabase project **pauses after about 7 days of inactivity**. A Vercel cron job (`vercel.json`) calls `/api/cron/keep-alive` at 09:00 UTC on Mondays and Thursdays. The route runs one tiny read against `products`, and that traffic is what keeps the project active.

The route needs `CRON_SECRET` set in the Vercel project settings. Vercel sends it as a `Bearer` token and the route rejects any request without the right one (with a 401), so it cannot be triggered by anyone else. If `CRON_SECRET` or the Supabase variables are missing, the route fails with a 500 and logs which variable is missing, never its value. If the project does pause, restore it from the Supabase dashboard.

### Deployment

The site is deployed on **Vercel**. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `CRON_SECRET` in the Vercel project settings; Vercel picks up the cron schedule from `vercel.json`. Database changes are not deployed by Vercel: run any new file in `supabase/migrations/` in the Supabase SQL Editor.

### Setting up the admin account

1. In the Supabase dashboard, go to **Authentication > Users > Add user** and create the owner's account (tick "Auto Confirm User").
2. Turn off **Allow new users to sign up** in the authentication settings.
3. Run the SQL files in `supabase/migrations/` in order (see [Migrations](#migrations)), putting the new account's user ID into the two owner-only files first.
4. Visit `/admin`. You will be redirected to `/login`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm test` | Run unit and component tests (Vitest) |
| `npm run test:watch` | Run unit and component tests in watch mode |
| `npm run test:e2e` | Run browser end-to-end tests (Playwright) |

## Testing

- `npm test` — unit and component tests (Vitest + Testing Library). Covers the inquiry links, product card, image carousel and lightbox, the admin add, edit and delete flows, image upload cleanup and form validation. No server or network access needed.
- `npm run test:e2e` — browser and security checks (Playwright). Needs the dev server (started automatically via `webServer` in `playwright.config.ts` if one isn't already running on port 3000) and a working `.env.local`. `e2e/security.spec.ts` runs against the **real Supabase project** and checks that:
  - anonymous visitors can read products but cannot insert, update or delete them, or upload to or delete from the `product-images` bucket;
  - a signed-in user who is **not** the owner cannot write either (see below);
  - the security headers (CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and others) are sent, and the policy does not block anything the pages need.
- **Non-owner test user.** The non-owner checks need a second Supabase user: create a throwaway one under **Authentication > Users** (never the admin account) and add `E2E_NONOWNER_EMAIL` and `E2E_NONOWNER_PASSWORD` to `.env.local`. When either is missing those tests are skipped, not failed.
- Signed-in **owner** end-to-end tests are intentionally not included, so the bucket's size and type limits are not covered by an automated test; check them by hand in `/admin` after changing them.

## Design

A warm, quiet boutique look: cream and sand backgrounds, fine 1px borders and small letter-spaced uppercase labels.

- **Fonts** (loaded with `next/font/google` in `app/layout.tsx`): Fraunces for headings (`font-display`), Jost for body text (`font-sans`) and Caveat (`font-hand`) for short handwritten notes.
- **Brand colours** (`tailwind.config.js`), taken from the client's logo: `brand-orange` #E8690B, `brand-olive` #7F8A25 and `brand-thread` #8E8E8E. On cream they are only about 3:1, so small text uses the darker `brand-orange-dark` #A64B00 and `brand-olive-dark` #5F6A1A (both above 4.5:1).
- **Neutrals**: `cream` #FBF7F1 (page background), `sand` #F1E9DD (soft bands), `line` #E7DDCF, `cocoa` #3F342C (text), `taupe` #8B7B6B and `taupe-dark` #6F5F50 (small text), and `blush` #FBDDC4 (a very soft orange tint).
- **Logo** files are in `public/brand/`: `logo-transparent-800.png` (header), `logo-transparent.png` (full resolution), `logo-square.png` (favicon and share preview) and `logo.png` (the untouched original). To replace the logo, swap those files, keeping the names. `app/icon.png` is a copy of `logo-square.png`, so copy the new square version there as well.
- **Welcome text** on the homepage lives in `lib/content.ts`. Edit the paragraphs there.

## Design and interaction

A handmade, playful look that stays quiet enough to read comfortably.

- **Palette**: the crochet pieces, thread and accents use the brand orange and olive described in the Design note above. For text use the `-dark` variants so contrast meets WCAG AA.
- **Fonts** (`app/layout.tsx`): Fraunces for headings (`font-display`), Jost for body text and Caveat (`font-hand`) for short handwritten notes only.
- **Peeking pieces** (`components/PeekingPieces.tsx`): crochet motifs peek in from the page edges, sway gently and slide with the scroll. Their positions and sizes live in `lib/peekPieces.ts`. Everything is decorative and switches off under `prefers-reduced-motion`.
- **Yarn thread** (`components/YarnThread.tsx`): a thread winds down behind the page and draws itself as you scroll. Hidden on small screens.
- **Scroll reveal** (`components/Reveal.tsx`) fades sections and cards in once, without hiding anything before the page has loaded.
- **Lightbox** (`components/ImageLightbox.tsx`): click a product image to see it larger, on the same slide and with the same arrows, plus the price and inquiry buttons. Esc or a click outside closes it.

**Use real photos instead of the SVG pieces.** Cut the piece out of its photo so the background is transparent, save it as PNG or WebP in `public/crochet/`, then set `src: '/crochet/your-file.webp'` on a piece in `lib/peekPieces.ts`.

**Set the hero photo.** Put the image in `public/` and set `HERO_IMAGE` in `lib/siteImages.ts`. While it is `null`, the hero shows a crochet composition.

## Roadmap

- [x] Storefront with search and status filter
- [x] Admin inventory manager
- [x] Supabase Auth with a protected `/admin` and locked-down database rules
- [x] Instagram DM and pre-filled email inquiry buttons on each product
- [x] Testimonial carousel celebrating the 1,000+ pieces milestone
- [x] Keep-alive cron route and `vercel.json` to stop the free Supabase database from pausing
- [x] Luxury design pass
- [x] Deployed on Vercel
- [x] Owner-only database and storage policies, bucket limits, constraints and security headers
- [ ] Real product photography

## Notes

- Prices are in AED and the site targets the UAE market only.
- Instagram links cannot carry pre-written messages, so the DM button opens the chat and the email button carries the product name and price.
- Testimonials live in lib/testimonials.ts. Add real customer quotes there; sample slides only appear in development.

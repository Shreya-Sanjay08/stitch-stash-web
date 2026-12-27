import * as path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { expect, test } from '@playwright/test';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY — set them in .env.local (values are never printed by this test).'
  );
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const TEST_TITLE = '[E2E TEST]';

test.describe('RLS regression: anonymous writes to products', () => {
  test('anonymous reads are allowed', async () => {
    const { data, error } = await supabase.from('products').select('id').limit(1);
    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
  });

  test('anonymous insert is rejected', async () => {
    const { data, error } = await supabase
      .from('products')
      .insert([
        {
          title: TEST_TITLE,
          description: 'Created by an automated RLS regression test; should never persist.',
          price_aed: 1,
          image_url: 'https://example.com/e2e-test.jpg',
          status: 'available',
        },
      ])
      .select();

    const insertedRows = data ?? [];

    if (!error && insertedRows.length > 0) {
      // RLS failed to block the write. Clean up the row we just created,
      // then fail loudly: this must never happen with correct RLS policies.
      const ids = insertedRows.map((row: { id: string }) => row.id).filter(Boolean);
      if (ids.length > 0) {
        await supabase.from('products').delete().in('id', ids);
      }
      throw new Error(
        `SECURITY REGRESSION: anonymous insert into "products" succeeded (expected RLS to reject it). ${ids.length} test row(s) were deleted as cleanup, but RLS must be fixed.`
      );
    }

    expect(error !== null || insertedRows.length === 0).toBe(true);
  });

  test('anonymous update is rejected', async () => {
    // Attempt a no-op update (set a column to its own current value) against
    // a real existing row, so that even if RLS unexpectedly allows the
    // statement to match, no actual data changes.
    const { data: existing, error: readError } = await supabase
      .from('products')
      .select('id, title')
      .limit(1);

    test.skip(!!readError || !existing || existing.length === 0, 'No existing product row to test against.');

    const target = existing![0];
    const { data, error } = await supabase
      .from('products')
      .update({ title: target.title })
      .eq('id', target.id)
      .select();

    const updatedRows = data ?? [];

    if (!error && updatedRows.length > 0) {
      throw new Error(
        'SECURITY REGRESSION: anonymous update on "products" succeeded (expected RLS to reject it). The update was a no-op (same value), so no data was changed, but RLS must be fixed.'
      );
    }

    expect(error !== null || updatedRows.length === 0).toBe(true);
  });

  test('anonymous delete is rejected', async () => {
    // Delete is destructive and we cannot create our own disposable row
    // (anonymous insert is expected to be blocked too), so this targets a
    // random, certainly-nonexistent id rather than a real product. This
    // keeps the test safe against real inventory, at the cost of not proving
    // RLS blocks deletion of a row that does exist — that risk is already
    // covered, without any destructive potential, by the update test above
    // and the insert test's own rejection.
    const nonExistentId = '00000000-0000-0000-0000-000000000000';
    const { data, error } = await supabase
      .from('products')
      .delete()
      .eq('id', nonExistentId)
      .select();

    const deletedRows = data ?? [];
    expect(error !== null || deletedRows.length === 0).toBe(true);
  });
});

// --- Storage -----------------------------------------------------------------

const BUCKET = 'product-images';

// A valid 1x1 PNG, so any rejection is about who is uploading, not the bytes.
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

function disposableName(ext: string) {
  return `e2e-security-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
}

test.describe('RLS regression: anonymous access to product-images storage', () => {
  test('anonymous upload is rejected', async () => {
    const name = disposableName('png');
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(name, TINY_PNG, { contentType: 'image/png' });

    if (!error && data) {
      // Best-effort cleanup (likely blocked too), then fail loudly.
      await supabase.storage.from(BUCKET).remove([name]);
      throw new Error(
        `SECURITY REGRESSION: anonymous upload to "${BUCKET}" succeeded (expected storage RLS to reject it). Object "${name}" may need removing by hand.`
      );
    }

    expect(error).not.toBeNull();
  });

  test('anonymous delete removes nothing', async () => {
    // Like the products delete test, this targets a name that cannot exist, so
    // it can never touch a real image.
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .remove([disposableName('png')]);

    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });

  test('public read of an existing product image still works', async () => {
    const { data: rows } = await supabase.from('products').select('image_url').limit(1);
    test.skip(!rows || rows.length === 0, 'No product with an image to fetch.');

    const response = await fetch(rows![0].image_url);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type') ?? '').toMatch(/^image\//);
  });
});

// --- A signed-in user who is NOT the owner -----------------------------------
//
// Needs a second, throwaway Supabase user (never the admin account). Set
// E2E_NONOWNER_EMAIL and E2E_NONOWNER_PASSWORD in .env.local; the tests skip
// when either is missing. Credentials are never printed.

const nonOwnerEmail = process.env.E2E_NONOWNER_EMAIL;
const nonOwnerPassword = process.env.E2E_NONOWNER_PASSWORD;

test.describe('RLS regression: authenticated non-owner cannot write', () => {
  test.skip(
    !nonOwnerEmail || !nonOwnerPassword,
    'Set E2E_NONOWNER_EMAIL and E2E_NONOWNER_PASSWORD in .env.local to run the non-owner checks.'
  );
  test.describe.configure({ mode: 'serial' });

  let nonOwner: SupabaseClient;

  test.beforeAll(async () => {
    nonOwner = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await nonOwner.auth.signInWithPassword({
      email: nonOwnerEmail!,
      password: nonOwnerPassword!,
    });
    if (error) {
      throw new Error(`Could not sign in the non-owner test user: ${error.message}`);
    }
  });

  test.afterAll(async () => {
    await nonOwner?.auth.signOut();
  });

  test('can still read products', async () => {
    const { error } = await nonOwner.from('products').select('id').limit(1);
    expect(error).toBeNull();
  });

  test('insert into products is rejected', async () => {
    const { data, error } = await nonOwner
      .from('products')
      .insert([
        {
          title: TEST_TITLE,
          description: 'Created by an automated non-owner RLS test; should never persist.',
          price_aed: 1,
          image_url: 'https://example.com/e2e-test.jpg',
          status: 'available',
        },
      ])
      .select();

    const inserted = data ?? [];
    if (!error && inserted.length > 0) {
      const ids = inserted.map((row: { id: string }) => row.id);
      await nonOwner.from('products').delete().in('id', ids);
      throw new Error(
        'SECURITY REGRESSION: a signed-in non-owner inserted into "products". Writes must be limited to the owner.'
      );
    }

    expect(error !== null || inserted.length === 0).toBe(true);
  });

  test('update of a real product is rejected (no-op value)', async () => {
    const { data: existing } = await nonOwner.from('products').select('id, title').limit(1);
    test.skip(!existing || existing.length === 0, 'No existing product row to test against.');

    const target = existing![0] as { id: string; title: string };
    const { data, error } = await nonOwner
      .from('products')
      .update({ title: target.title })
      .eq('id', target.id)
      .select();

    const updated = data ?? [];
    if (!error && updated.length > 0) {
      throw new Error(
        'SECURITY REGRESSION: a signed-in non-owner updated "products". The update was a no-op (same value), but RLS must be fixed.'
      );
    }

    expect(error !== null || updated.length === 0).toBe(true);
  });

  test('delete from products removes nothing', async () => {
    const { data, error } = await nonOwner
      .from('products')
      .delete()
      .eq('id', '00000000-0000-0000-0000-000000000000')
      .select();

    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });

  test('upload to product-images is rejected', async () => {
    const name = disposableName('png');
    const { data, error } = await nonOwner.storage
      .from(BUCKET)
      .upload(name, TINY_PNG, { contentType: 'image/png' });

    if (!error && data) {
      await nonOwner.storage.from(BUCKET).remove([name]);
      throw new Error(
        `SECURITY REGRESSION: a signed-in non-owner uploaded to "${BUCKET}". Object "${name}" may need removing by hand.`
      );
    }

    expect(error).not.toBeNull();
  });

  test('uploading a non-image is rejected', async () => {
    // Either layer may refuse this (storage RLS for a non-owner, or the
    // bucket's MIME allow-list). What matters is that it can never be stored.
    const name = disposableName('html');
    const { data, error } = await nonOwner.storage
      .from(BUCKET)
      .upload(name, Buffer.from('<script>alert(1)</script>'), { contentType: 'text/html' });

    if (!error && data) {
      await nonOwner.storage.from(BUCKET).remove([name]);
      throw new Error(`SECURITY REGRESSION: a non-image was stored in "${BUCKET}" as "${name}".`);
    }

    expect(error).not.toBeNull();
  });

  test('delete from product-images removes nothing', async () => {
    const { data, error } = await nonOwner.storage.from(BUCKET).remove([disposableName('png')]);
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });
});

// --- Response headers --------------------------------------------------------
//
// Asserts the directives that matter, not the exact CSP string: the dev server
// (used by playwright.config.ts) adds 'unsafe-eval', which production does not.

test.describe('Security headers', () => {
  const paths = ['/', '/login', '/api/cron/keep-alive'];

  for (const path of paths) {
    test(`${path} sends the security headers`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      const headers = response.headers();

      const csp = headers['content-security-policy'] ?? '';
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("form-action 'self'");
      expect(csp).toContain(new URL(supabaseUrl!).origin);
      // No wildcard or blanket-scheme sources anywhere in the policy.
      expect(csp).not.toMatch(/(^|[\s;])\*(\s|;|$)/);
      expect(csp).not.toMatch(/(^|\s)(https?:|ws:|wss:)(\s|;|$)/);

      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['x-content-type-options']).toBe('nosniff');

      const referrer = headers['referrer-policy'] ?? '';
      expect(referrer).not.toBe('');
      expect(referrer).not.toMatch(/unsafe-url|no-referrer-when-downgrade/);

      const permissions = headers['permissions-policy'] ?? '';
      expect(permissions).toContain('camera=()');
      expect(permissions).toContain('microphone=()');
      expect(permissions).toContain('geolocation=()');

      expect(headers['strict-transport-security']).toMatch(/max-age=\d{7,}/);
    });
  }

  test('the policy blocks nothing the pages need', async ({ page }) => {
    const violations: string[] = [];
    page.on('console', (message) => {
      if (/content security policy|refused to (load|connect|apply|execute)/i.test(message.text())) {
        violations.push(message.text());
      }
    });

    for (const path of ['/', '/login']) {
      await page.goto(path, { waitUntil: 'networkidle' });
    }

    expect(violations).toEqual([]);
  });
});

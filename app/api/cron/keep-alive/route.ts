import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Hashing first gives both sides the same length, which timingSafeEqual requires,
// and means the comparison time never depends on how much of the secret matched.
function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest()
  );
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  // Fail closed: a missing secret must never allow access.
  if (!cronSecret || !safeEqual(request.headers.get('authorization') ?? '', `Bearer ${cronSecret}`)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // Checked after the secret, so an unauthenticated caller learns nothing about
  // the configuration. The log names the variable, never a value.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    console.error('keep-alive misconfigured: missing environment variable NEXT_PUBLIC_SUPABASE_URL');
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  if (!supabaseAnonKey) {
    console.error('keep-alive misconfigured: missing environment variable NEXT_PUBLIC_SUPABASE_ANON_KEY');
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const { error } = await supabase.from('products').select('id').limit(1);

  if (error) {
    console.error('keep-alive query failed:', error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true, checkedAt: new Date().toISOString() });
}

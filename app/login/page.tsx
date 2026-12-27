'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setErrorMessage('Incorrect email or password');
      setLoading(false);
      return;
    }

    router.push('/admin');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-cream text-cocoa flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-4xl font-medium text-center text-cocoa mb-8">Stitch Stash</h1>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-sm border border-line space-y-4"
        >
          <h2 className="font-display text-2xl font-medium text-cocoa pb-2 border-b border-line">
            Admin Login
          </h2>

          {errorMessage && (
            <div className="bg-cream text-brand-orange-dark p-3 rounded-full text-xs font-medium border border-brand-orange">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Email</label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                // ::-ms-reveal is Edge's built-in eye, which would sit beside ours.
                className="w-full min-h-[44px] pl-3 pr-12 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive [&::-ms-reveal]:hidden"
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-sm text-taupe-dark hover:text-cocoa hover:bg-cream transition"
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="M4 4l16 16" />}
                </svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cocoa text-cream min-h-[44px] rounded-full text-sm tracking-wide hover:bg-cocoa/90 transition disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link href="/" className="text-sm text-taupe-dark hover:text-brand-olive-dark transition">
            ← Back to Store
          </Link>
        </div>
      </div>
    </div>
  );
}

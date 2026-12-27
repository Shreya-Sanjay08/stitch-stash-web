'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';

export const NAV_LINKS = [
  { label: 'Shop', href: '#collection' },
  { label: 'Story', href: '#story' },
  { label: 'Contact', href: '#contact' },
];

const linkClass =
  'inline-flex items-center min-h-[44px] text-xs uppercase tracking-widest text-cocoa hover:text-brand-olive-dark transition';

/** Slim sticky header. Below 640px the links sit in a menu. */
export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      className="sticky top-0 z-30 bg-cream/95 backdrop-blur border-b border-line"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        setOpen(false);
        buttonRef.current?.focus();
      }}
    >
      <nav aria-label="Main" className="max-w-6xl mx-auto px-6 md:px-12 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center min-h-[44px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-transparent-800.png"
            alt="Stitch Stash"
            width={68}
            height={52}
            fetchPriority="high"
            decoding="async"
            className="h-[52px] w-auto"
          />
        </Link>

        <ul className="hidden sm:flex items-center gap-8">
          {NAV_LINKS.map(({ label, href }) => (
            <li key={href}>
              <a href={href} className={linkClass}>
                {label}
              </a>
            </li>
          ))}
        </ul>

        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="sm:hidden inline-flex items-center gap-2 min-h-[44px] min-w-[44px] justify-end text-xs uppercase tracking-widest text-cocoa"
        >
          {open ? 'Close' : 'Menu'}
          {/* Three stitches, crossed when open */}
          <svg aria-hidden="true" width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="#A64B00" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <path d="M4 2l12 12M16 2L4 14" />
            ) : (
              <path d="M2 2h16M2 8h16M2 14h16" strokeDasharray="5 3.5" />
            )}
          </svg>
        </button>
      </nav>

      <ul
        id="mobile-menu"
        hidden={!open}
        className="sm:hidden absolute inset-x-0 top-full bg-cream border-b border-line px-6 py-2"
      >
        {NAV_LINKS.map(({ label, href }) => (
          <li key={href} className="border-b border-dashed border-line last:border-b-0">
            <a href={href} onClick={() => setOpen(false)} className={`${linkClass} w-full min-h-[52px]`}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

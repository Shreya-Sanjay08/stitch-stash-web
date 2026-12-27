import { INSTAGRAM_PROFILE_URL, CONTACT_EMAIL } from '../lib/inquiry';
import YarnUnderline from './YarnUnderline';

const FACTS = ['Handmade in the UAE', '10+ years of artisan experience', '1,000+ custom pieces'];

const linkClass =
  'inline-flex items-center justify-center min-h-[44px] min-w-[9rem] rounded-full border border-cocoa px-6 text-xs uppercase tracking-widest text-cocoa hover:bg-cream transition';

/** Footer, and the header's "Contact" target. */
export default function SiteFooter() {
  return (
    <footer id="contact" className="scroll-mt-16 relative bg-sand border-t border-line px-6 py-14 text-center">
      <div className="relative z-[2] max-w-3xl mx-auto flex flex-col items-center">
        <p className="font-display text-3xl font-medium text-cocoa">Stitch Stash</p>
        <YarnUnderline className="mx-auto mb-3" />
        <p className="text-xs uppercase tracking-[0.3em] text-brand-olive-dark mb-8">Traditional Handicraft Works</p>

        <ul className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-8 mb-8 text-sm text-cocoa">
          {FACTS.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>

        <p className="font-hand text-3xl text-brand-olive-dark -rotate-2 mb-4">Order directly with the maker</p>
        <div className="flex flex-wrap justify-center gap-3 mb-10">
          <a href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            Instagram
          </a>
          <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
            Email
          </a>
        </div>

        <p className="text-xs text-taupe-dark">
          © {new Date().getFullYear()} Stitch Stash. All rights reserved. Crafted with patience and yarn.
        </p>
      </div>
    </footer>
  );
}

import { HERO_IMAGE } from '../lib/siteImages';
import { GrannySquare, YarnBall } from './crochet';

/** A crochet hook working a few rows of stitches. */
function Stitching() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[
          { y: 48, color: '#E8690B' },
          { y: 64, color: '#7F8A25' },
          { y: 80, color: '#A64B00' },
        ].map(({ y, color }) => (
          <path key={y} d={`M12 ${y}l9 10 9-10 9 10 9-10 9 10 9-10 9 10 9-10`} stroke={color} strokeWidth="5" />
        ))}
        {/* hook and the working yarn */}
        <path d="M86 6L52 36c-4 4-10 1-8-4" stroke="#3F342C" strokeWidth="4" />
        <path d="M48 36C38 44 24 24 8 34" stroke="#E8690B" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

const STEPS = [
  { label: 'Yarn', art: <YarnBall className="w-full h-full" /> },
  { label: 'Stitching', art: <Stitching /> },
  {
    label: 'Your piece',
    art: HERO_IMAGE ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={HERO_IMAGE} alt="Handmade crochet pieces by Stitch Stash" className="w-full h-full object-cover rounded-full" />
    ) : (
      <GrannySquare className="w-full h-full rotate-6" />
    ),
  },
];

export default function Hero() {
  return (
    <header id="hero" className="relative z-[2] w-full max-w-3xl mx-auto px-6 pt-10 pb-14 md:pt-16 md:pb-20 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-brand-olive-dark mb-4">Handmade in the UAE</p>
      <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-[1.05] text-cocoa mb-8 md:mb-10">
        Handcrafted crochet &amp; fabric pieces
      </h1>

      <ol className="flex items-start justify-center mb-8 md:mb-10">
        {STEPS.map(({ label, art }, i) => (
          <li key={label} className="flex items-start">
            {/* a running stitch from the step before */}
            {i > 0 && (
              <svg aria-hidden="true" viewBox="0 0 40 12" className="w-5 sm:w-16 h-3 mt-8 sm:mt-12 shrink-0" preserveAspectRatio="none">
                <path d="M1 7C10 1 18 11 27 6S36 4 39 6" fill="none" stroke="#E8690B" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
              </svg>
            )}
            <div className="hero-step w-[5.5rem] sm:w-32 flex flex-col items-center" style={{ animationDelay: `${i * 250}ms` }}>
              <div className="w-20 h-20 sm:w-28 sm:h-28">{art}</div>
              <span className="mt-2 font-hand text-xl sm:text-2xl text-brand-olive-dark">{label}</span>
            </div>
          </li>
        ))}
      </ol>

      <a
        href="#collection"
        className="inline-flex items-center justify-center min-h-[48px] bg-cocoa text-cream px-10 rounded-full text-sm tracking-wide hover:bg-cocoa/90 transition"
      >
        Explore the collection
      </a>
    </header>
  );
}

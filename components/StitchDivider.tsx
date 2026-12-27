/** A row of running stitches with three cross-stitches in the middle, between sections. */
export default function StitchDivider() {
  const line = <span className="flex-1 border-t-2 border-dashed border-brand-olive/45" />;
  return (
    <div data-divider aria-hidden="true" className="relative z-[2] w-full max-w-3xl mx-auto px-6 flex items-center gap-4">
      {line}
      <svg width="56" height="12" viewBox="0 0 56 12" fill="none" strokeWidth="2" strokeLinecap="round" className="shrink-0" focusable="false">
        <path d="M2 2l8 8M10 2l-8 8" stroke="#7F8A25" />
        <path d="M24 2l8 8M32 2l-8 8" stroke="#E8690B" />
        <path d="M46 2l8 8M54 2l-8 8" stroke="#7F8A25" />
      </svg>
      {line}
    </div>
  );
}

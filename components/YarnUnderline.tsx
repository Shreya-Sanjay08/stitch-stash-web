/** A loose strand of yarn under a heading. */
export default function YarnUnderline({ className = 'mx-auto' }: { className?: string }) {
  return (
    <svg data-underline aria-hidden="true" focusable="false" width="144" height="14" viewBox="0 0 144 14" fill="none" className={`block mt-2 ${className}`}>
      <path
        d="M3 9C20 3 34 12 52 8S84 2 102 8s26 3 33-2c4-3 8 0 5 3"
        stroke="#E8690B"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

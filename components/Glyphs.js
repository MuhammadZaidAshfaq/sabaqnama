/* Small SVG marks used in place of text symbols, so no emoji or dingbat ever renders. */

export function Tick({ className = "h-3.5 w-3.5" }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true" focusable="false">
      <path
        d="M4 10.5l4 4 8-9"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Cross({ className = "h-3.5 w-3.5" }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true" focusable="false">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Diamond({ className = "h-2.5 w-2.5" }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true" focusable="false">
      <path d="M5 0l5 5-5 5-5-5z" fill="currentColor" />
    </svg>
  );
}

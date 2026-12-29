export function TitleSwoop({ className = 'title-swoop' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 12"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M3 8.5C58 2.5 148 1.5 215 6.5C172 8 118 8.2 76 10"
        stroke="#111111"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroBurst({ className = 'hero-burst' }) {
  return (
    <svg className={className} viewBox="0 0 36 28" fill="none" aria-hidden="true">
      <path d="M12 24L5 11" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M21 21L21 4" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M28 24L33 14" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function SideBurst({ className = 'title-burst-side' }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M4 9L14 3" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M5 15L22 14" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M4 21L15 25" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

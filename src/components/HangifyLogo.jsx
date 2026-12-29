export default function HangifyLogo({ theme = 'light', badge = '', compact = false }) {
  const isDark = theme === 'dark';

  return (
    <span className={`hangify-logo ${isDark ? 'is-dark' : 'is-light'} ${compact ? 'is-compact' : ''}`}>
      <svg
        className="hangify-mark"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="10"
          fill="#FFC71F"
          stroke="#111111"
          strokeWidth="2.4"
        />
        {/* Hanging pin & cords */}
        <circle cx="18" cy="8.5" r="2" fill="#111111" />
        <path
          d="M16.5 10L11 15.5M19.5 10L25 15.5"
          stroke="#111111"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Tilted minimal A4 frame silhouette */}
        <rect
          x="9.5"
          y="14.5"
          width="17"
          height="13.5"
          rx="2.6"
          fill="#FFFFFF"
          stroke="#111111"
          strokeWidth="2.2"
        />
        {/* Minimal art motif inside frame */}
        <circle cx="14.5" cy="19.5" r="2" fill="#111111" />
        <path
          d="M12 25.5L16.8 20.8L19.8 23.8L21.8 21.8L24.5 25.5"
          stroke="#111111"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="hangify-text">
        hangify<span className="hangify-dot">.</span>
      </span>

      {badge && <span className="hangify-badge">{badge}</span>}
    </span>
  );
}

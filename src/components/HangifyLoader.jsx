export default function HangifyLoader({ fullScreen = true, size = 68 }) {
  return (
    <div
      className={`hg-loader ${fullScreen ? 'is-fullscreen' : 'is-inline'}`}
      role="status"
      aria-label="Loading"
    >
      <div className="hg-loader-stage" style={{ width: size, height: size }}>
        <span className="hg-loader-pulse" aria-hidden="true" />
        <svg
          className="hg-loader-svg"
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
          <g className="hg-loader-pendulum">
            <circle cx="18" cy="8.5" r="2" fill="#111111" />
            <path
              d="M16.5 10L11 15.5M19.5 10L25 15.5"
              stroke="#111111"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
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
            <circle cx="14.5" cy="19.5" r="2" fill="#111111" />
            <path
              d="M12 25.5L16.8 20.8L19.8 23.8L21.8 21.8L24.5 25.5"
              stroke="#111111"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
      <span className="hg-loader-shadow" aria-hidden="true" />
    </div>
  );
}

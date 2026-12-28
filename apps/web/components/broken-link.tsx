/** Two halves of a chain link, for pages where something went wrong. */
export const BrokenLink = () => (
  <svg viewBox="0 0 320 130" className="mb-8 w-full max-w-md" aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="24" strokeLinecap="butt">
      <path className="rise" d="M136 22H66a43 43 0 0 0 0 86h54" />
      <path
        className="rise"
        style={{ '--i': 2 } as React.CSSProperties}
        d="M200 14l58 12a43 43 0 0 1-17 84l-72-15"
      />
    </g>
  </svg>
)

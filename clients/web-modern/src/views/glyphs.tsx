type GlyphProps = {
  className?: string;
};

/** Filled Discord-ish public/community mark — soft blue globe. */
export function GlyphGlobe({ className }: GlyphProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" fill="#3b82f6" />
      <path
        d="M4.6 9.2h14.8M4.6 14.8h14.8M12 2.2c2.4 2.6 3.6 5.9 3.6 9.8S14.4 19.2 12 21.8C9.6 19.2 8.4 15.9 8.4 12S9.6 4.8 12 2.2Z"
        fill="none"
        stroke="#dbeafe"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="4.2"
        ry="9.4"
        fill="none"
        stroke="#93c5fd"
        strokeWidth="1.35"
      />
    </svg>
  );
}

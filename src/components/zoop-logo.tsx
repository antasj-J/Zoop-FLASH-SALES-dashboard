/**
 * Zoop wordmark — the only "branded" type in the app (UI guidelines §11).
 * Inline SVG so we don't depend on a binary asset. The play-triangle (echoing
 * the livestream brand) sits inside the first "o".
 * Appears at 24px in the sidebar header and 36px on login.
 */
export function ZoopLogo({ height = 24 }: { height?: number }) {
  return (
    <svg
      height={height}
      viewBox="0 0 78 28"
      fill="none"
      role="img"
      aria-label="Zoop"
      style={{ display: "block" }}
    >
      <text
        x="0"
        y="22"
        fontFamily="var(--font-inter), sans-serif"
        fontSize="26"
        fontWeight="600"
        letterSpacing="-1"
        fill="var(--zoop-yellow)"
      >
        zoop
      </text>
      {/* play triangle inside the first 'o' */}
      <path d="M19 9 L26 14 L19 19 Z" fill="var(--zoop-black)" />
    </svg>
  );
}

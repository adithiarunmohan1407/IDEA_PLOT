// IDEA PLOT brand mark — inline SVG so it works offline and in previews.
export default function Logo({ size = 34, withText = true }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontFamily: "var(--font-head)",
        fontWeight: 700,
        letterSpacing: "-0.02em",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="ip-grad" x1="0" y1="0" x2="48" y2="48">
            <stop stopColor="#7C5CFF" />
            <stop offset="1" stopColor="#00C2FF" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="13" fill="url(#ip-grad)" />
        <path
          d="M11 33.5 19.5 24l6.5 5.5L37 15"
          stroke="#fff"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="37" cy="15" r="3.6" fill="#B9F227" />
        <circle cx="19.5" cy="24" r="2.4" fill="#fff" fillOpacity="0.9" />
      </svg>
      {withText && (
        <span style={{ fontSize: size > 40 ? "1.25rem" : "1.05rem" }}>
          IDEA<span style={{ color: "var(--primary-3)" }}> PLOT</span>
        </span>
      )}
    </span>
  );
}

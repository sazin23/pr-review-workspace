/** A page with a line down its margin, and a note beside it. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--gh-success)" />
      <path
        d="M7 10h9M7 16h9M7 22h6M20.5 6v20"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="25" cy="16" r="2.2" fill="#fff" />
    </svg>
  );
}

/** The mark: a road running to the horizon, with lane lines that turn it into the letter A. */
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <rect width="48" height="48" rx="11" fill="#ffd21f" />
      <path d="M19 7 H29 L43 41 H5 Z" fill="#14181d" />
      <path d="M22.6 14 H25.4 L27.4 25 H20.6 Z M19.6 31 H28.4 L30.4 41 H17.6 Z" fill="#ffd21f" />
    </svg>
  );
}

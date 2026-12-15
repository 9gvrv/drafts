/**
 * The default profile picture for local posts. It is drawn in SVG so there is
 * no image request and no external avatar service to depend on.
 */
export function DefaultAvatar({
  className = "h-10 w-10",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 ring-1 ring-white/10 ${className}`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full">
        <circle cx="20" cy="15.5" r="7.5" fill="rgba(255,255,255,0.88)" />
        <path
          d="M5 41c1.2-9.5 7.2-14.5 15-14.5s13.8 5 15 14.5"
          fill="rgba(255,255,255,0.88)"
        />
      </svg>
    </div>
  );
}

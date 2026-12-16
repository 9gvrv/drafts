/**
 * The default profile picture for local posts. It is drawn in SVG so there is
 * no image request and no external avatar service to depend on. The `app`
 * variant is the blue pencil mark used for posts from `draftx`.
 */
export function DefaultAvatar({
  className = "h-10 w-10",
  variant = "user",
}: {
  className?: string;
  variant?: "user" | "app";
}) {
  if (variant === "app") {
    return (
      <div
        aria-hidden="true"
        className={`shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-sky-400 via-accent to-blue-700 ring-1 ring-white/10 ${className}`}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full">
          <path
            d="M9.5 26.6V31h4.4l14-14-4.4-4.4-14 14Z"
            fill="rgba(255,255,255,0.92)"
          />
          <path
            d="M29.7 10.7c.8-.8.8-2.1 0-2.9l-1.5-1.5c-.8-.8-2.1-.8-2.9 0l-1.6 1.6 4.4 4.4 1.6-1.6Z"
            fill="rgba(255,255,255,0.92)"
          />
        </svg>
      </div>
    );
  }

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

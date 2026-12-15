/**
 * `pg` (via `pg-connection-string`) currently treats `sslmode=prefer`,
 * `require` and `verify-ca` as aliases for `verify-full`, but warns that the
 * next major version switches them to the weaker libpq semantics. Neon hands
 * out connection strings with `sslmode=require`, so we make the behaviour the
 * app already relies on explicit: `verify-full`.
 *
 * Keeping this in plain JS lets `scripts/migrate.mjs` share it without a build
 * step.
 *
 * See https://www.postgresql.org/docs/current/libpq-ssl.html
 */

const LEGACY_SSL_MODES = new Set(["prefer", "require", "verify-ca"]);

/**
 * @param {string} connectionString
 * @returns {string}
 */
export function withVerifiedSsl(connectionString) {
  let url;
  try {
    url = new URL(connectionString);
  } catch {
    // Not a URL (e.g. a libpq keyword/value DSN) — leave it untouched.
    return connectionString;
  }

  const sslmode = url.searchParams.get("sslmode")?.toLowerCase();
  if (!sslmode || !LEGACY_SSL_MODES.has(sslmode)) {
    return connectionString;
  }

  // Respect an explicit opt-in to libpq semantics.
  if (url.searchParams.get("uselibpqcompat") === "true") {
    return connectionString;
  }

  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}

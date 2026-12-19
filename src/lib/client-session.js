// ============================================================
// Client-side session fallback.
// ------------------------------------------------------------
// The server sets the session cookie via Set-Cookie (HttpOnly,
// partitioned). In embedded previews some environments drop that
// header, so login/register responses also carry the raw token
// in the body and the page mirrors it into document.cookie here.
// Same name/path/max-age → the server reads it identically.
// ============================================================

// keep in sync with SESSION_COOKIE in src/lib/auth.js
const SESSION_COOKIE = "idea_plot_session";

export function persistSessionToken(token) {
  if (!token || typeof document === "undefined") return;
  try {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SESSION_COOKIE}=${token}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
  } catch {
    /* storage unavailable — the Set-Cookie header remains the primary path */
  }
}

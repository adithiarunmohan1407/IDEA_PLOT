// ============================================================
// Shared helpers: JSON responses, errors, input parsing
// ============================================================

/** Standard JSON success response. */
export function ok(data, init = {}) {
  return Response.json({ success: true, ...data }, init);
}

/** Standard JSON error response. */
export function fail(message, status = 400, extra = {}) {
  return Response.json({ success: false, error: message, ...extra }, { status });
}

/** Application error carrying an HTTP status. */
export class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Parse and validate a JSON request body with a Zod schema.
 * Throws ApiError(400) with a readable message on failure.
 */
export async function readBody(request, schema) {
  let raw;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError("Request body must be valid JSON.", 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues?.[0];
    const msg = first ? `${first.path.join(".") || "value"}: ${first.message}` : "Invalid input.";
    throw new ApiError(msg, 400);
  }
  return parsed.data;
}

/**
 * Lightweight CSRF defence for state-changing requests: browsers
 * always attach an Origin header to cross-site POST/PUT/DELETE,
 * so we reject anything whose host is not this app's own host.
 *
 * Comparison is HOST-based (not a full origin string) so it survives
 * reverse proxies that rewrite `Host`, drop `X-Forwarded-Proto`, or
 * append default ports — none of which make a request cross-site.
 * The allowed host set is:
 *   - `X-Forwarded-Host` (first value, set by Vercel / reverse proxies)
 *   - the `Host` header the browser addressed us by
 *   - hosts from the optional APP_ORIGIN / APP_URL env var (comma
 *     separated), for proxies that rewrite Host to an internal address
 * Default ports (:80 / :443) are ignored, and a foreign Origin —
 * e.g. https://evil.example — is always rejected with 403.
 */
export function assertSameOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const origin = request.headers.get("origin");
  if (!origin) return; // non-browser client (curl, server-to-server)

  const normHost = (h) =>
    String(h || "")
      .trim()
      .toLowerCase()
      .replace(/:(80|443)$/, "");

  let originHost;
  try {
    originHost = normHost(new URL(origin).host);
  } catch {
    throw new ApiError("Cross-origin request blocked.", 403);
  }
  if (!originHost || originHost === "null") {
    throw new ApiError("Cross-origin request blocked.", 403);
  }

  const allowed = new Set();
  const addHost = (h) => {
    const n = normHost(h);
    if (n) allowed.add(n);
  };
  addHost((request.headers.get("x-forwarded-host") || "").split(",")[0]);
  addHost((request.headers.get("host") || "").split(",")[0]);
  for (const raw of (process.env.APP_ORIGIN || process.env.APP_URL || "").split(",")) {
    const v = raw.trim().replace(/\/+$/, "");
    if (!v) continue;
    try {
      addHost(new URL(v).host);
    } catch {
      /* ignore malformed entries */
    }
  }

  if (allowed.size === 0) return; // nothing to compare against
  if (!allowed.has(originHost)) {
    throw new ApiError("Cross-origin request blocked.", 403);
  }
}

/**
 * Wrap a route handler so unexpected exceptions become clean JSON
 * 500s instead of HTML error pages, while ApiErrors keep their status.
 */
export function handler(fn) {
  return async (request, context) => {
    try {
      return await fn(request, context);
    } catch (err) {
      if (err instanceof ApiError) return fail(err.message, err.status);
      console.error("[api]", err);
      return fail("Something went wrong on the server. Please try again.", 500);
    }
  };
}

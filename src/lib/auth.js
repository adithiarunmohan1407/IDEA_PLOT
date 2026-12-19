// ============================================================
// Authentication — secure, database-backed, cross-device
// ------------------------------------------------------------
// • Passwords hashed with bcrypt (cost 12).
// • Session tokens are 256-bit random values stored in an
//   HTTP-only, SameSite=Lax cookie. Only an HMAC-SHA256 of the
//   token (keyed with AUTH_SECRET) is persisted in PostgreSQL,
//   so a database dump alone can never be replayed as a login.
// • Sessions live server-side → the same account works on any
//   browser/device, and logout revokes the session everywhere.
// ============================================================
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/responses";

export const SESSION_COOKIE = "idea_plot_session";
const SESSION_DAYS = 30;

// Pre-computed hash used to equalise timing when an email is unknown.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  // No hardcoded fallback ever: a missing/weak AUTH_SECRET is a hard error.
  throw new ApiError(
    "Server authentication is not configured. Set the AUTH_SECRET environment variable (see .env.example and docs/ENVIRONMENT.md).",
    500
  );
}

function sign(token) {
  return createHmac("sha256", getSecret()).update(token).digest("hex");
}

function safeEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// ------------------------------------------------------------
// Password helpers
// ------------------------------------------------------------
export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

/** Constant-ish-time password check that also runs when the user is unknown. */
export async function verifyPasswordSafe(password, hashOrNull) {
  if (!hashOrNull) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return verifyPassword(password, hashOrNull);
}

// ------------------------------------------------------------
// Session lifecycle
// ------------------------------------------------------------
export async function createSession(userId) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);

  await prisma.session.create({
    data: { tokenHash: sign(token), userId, expiresAt },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
    // CHIPS: partitioned cookie so the session also works when the app is
    // embedded in a cross-site iframe (live preview) where browsers block
    // unpartitioned third-party cookies. Harmless in normal top-level use.
    partitioned: true,
  });

  // `token` is also returned so API responses can carry it in the body as a
  // fallback for environments where Set-Cookie headers don't reach the page
  // (embedded previews / proxies) — see src/lib/client-session.js
  return { expiresAt, token };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await prisma.session.deleteMany({ where: { tokenHash: sign(token) } });
    } catch {
      /* already gone */
    }
  }
  // delete with the same attributes so the partitioned cookie is removed too
  store.delete(SESSION_COOKIE, {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    partitioned: true,
  });
}

// ------------------------------------------------------------
// Current user resolution
// ------------------------------------------------------------
const USER_INCLUDE = {
  // scalar fields (incl. role) are always returned by findUnique;
  // include only lists RELATIONS:
  profile: { include: { course: true } },
  domains: { include: { domain: true } },
  preferences: true,
};

/** Admin = DB role 'admin' or email listed in ADMIN_EMAILS (comma separated). */
export function isAdmin(user) {
  if (!user) return false;
  if (user.role === "admin") return true;
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(String(user.email || "").toLowerCase());
}

/** For server pages: admin-only; everyone else is redirected away. */
export async function requireAdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) redirect("/dashboard");
  return user;
}

/** Returns the logged-in user (with profile + domains) or null. */
export async function getSessionUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sign(token) },
    include: { user: { include: USER_INCLUDE } },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => {});
    return null;
  }

  return session.user;
}

/** For API routes: returns the user or throws a 401. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new ApiError("You must be logged in to do that.", 401);
  return user;
}

/** For server pages: redirects anonymous visitors to the login page. */
export async function requireUserPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Removes expired sessions (called opportunistically from login). */
export async function purgeExpiredSessions() {
  await prisma.session.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
}

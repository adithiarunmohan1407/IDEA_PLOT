// ============================================================
// POST /api/auth/login — verify credentials, start a session
// ============================================================
import { prisma } from "@/lib/db";
import { verifyPasswordSafe, createSession, purgeExpiredSessions } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { handler, readBody, ok, fail, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

// Brute-force protection: max 10 failed attempts per email per 15 minutes.
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const { email, password } = await readBody(request, loginSchema);

  const since = new Date(Date.now() - FAIL_WINDOW_MS);
  const recentFails = await prisma.loginAttempt.count({
    where: { key: email, createdAt: { gte: since } },
  });
  if (recentFails >= MAX_FAILS) {
    return fail(
      "Too many failed login attempts. Please wait 15 minutes before trying again.",
      429
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await verifyPasswordSafe(password, user?.passwordHash ?? null);

  if (!user || !valid) {
    await prisma.loginAttempt.create({ data: { key: email } });
    return fail("Invalid email or password.", 401);
  }

  // Success → clear the failure history for this account.
  await prisma.loginAttempt.deleteMany({ where: { key: email } });

  const { token } = await createSession(user.id);
  purgeExpiredSessions().catch(() => {});

  return ok({
    user: { id: user.id, name: user.name, email: user.email },
    message: `Welcome back, ${user.name.split(" ")[0]}!`,
    token,
  });
});

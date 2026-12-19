// ============================================================
// POST /api/profile/password — change password (requires the
// current password; revokes all other sessions afterwards).
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser, verifyPassword, hashPassword } from "@/lib/auth";
import { passwordSchema } from "@/lib/validation";
import { z } from "zod";
import { handler, readBody, ok, fail, assertSameOrigin } from "@/lib/responses";
import { SESSION_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(128),
  newPassword: passwordSchema,
});

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { currentPassword, newPassword } = await readBody(request, schema);

  const fresh = await prisma.user.findUnique({ where: { id: user.id } });
  const valid = await verifyPassword(currentPassword, fresh?.passwordHash ?? "");
  if (!valid) return fail("Your current password is incorrect.", 401);

  if (currentPassword === newPassword) {
    return fail("The new password must be different from the current one.", 400);
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  // Keep the current device signed in with a brand-new session.
  const { createSession } = await import("@/lib/auth");
  const { token } = await createSession(user.id);

  return ok({ message: "Password updated. Other devices have been signed out.", token });
});

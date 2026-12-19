// ============================================================
// POST /api/auth/register — create an account + start a session
// ============================================================
import { prisma } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { handler, readBody, ok, fail, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const { name, email, password } = await readBody(request, registerSchema);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return fail("An account with this email already exists. Try logging in instead.", 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      profile: { create: {} },
      preferences: {
        create: [
          { key: "defaultDifficulty", value: "Medium" },
          { key: "ideasPerGeneration", value: "6" },
        ],
      },
    },
  });

  const { token } = await createSession(user.id);

  return ok(
    {
      user: { id: user.id, name: user.name, email: user.email },
      message: "Account created successfully.",
      token,
    },
    { status: 201 }
  );
});

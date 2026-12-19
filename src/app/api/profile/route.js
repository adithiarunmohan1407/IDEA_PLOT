// ============================================================
// GET /api/profile — full profile for the logged-in user
// PUT /api/profile — update profile, domains and preferences
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";
import { handler, readBody, ok, fail, assertSameOrigin, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

async function loadProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: { include: { course: true } },
      domains: { include: { domain: true } },
      preferences: true,
    },
  });
  if (!user) throw new ApiError("Account not found.", 404);

  const prefs = {};
  for (const p of user.preferences) prefs[p.key] = p.value;

  return {
    user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
    profile: user.profile
      ? {
          college: user.profile.college,
          courseId: user.profile.courseId,
          course: user.profile.course
            ? { id: user.profile.course.id, name: user.profile.course.name }
            : null,
          year: user.profile.year,
          bio: user.profile.bio,
          github: user.profile.github,
          linkedin: user.profile.linkedin,
          updatedAt: user.profile.updatedAt,
        }
      : null,
    domains: user.domains.map((d) => ({
      id: d.domain.id,
      name: d.domain.name,
      slug: d.domain.slug,
      icon: d.domain.icon,
      color: d.domain.color,
    })),
    preferences: prefs,
  };
}

export const GET = handler(async () => {
  const user = await requireUser();
  return ok(await loadProfile(user.id));
});

export const PUT = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const data = await readBody(request, profileUpdateSchema);

  // Name-based inputs (onboarding flow) resolve to ids first.
  if (data.course && !data.courseId) {
    const c = await prisma.course.findFirst({
      where: { OR: [{ name: { equals: data.course, mode: "insensitive" } }, { slug: data.course }] },
    });
    if (c) data.courseId = c.id;
  }
  if (data.domains?.length) {
    const rows = await prisma.domain.findMany({
      where: { name: { in: data.domains, mode: "insensitive" } },
      select: { id: true },
    });
    data.domainIds = [...new Set([...(data.domainIds || []), ...rows.map((r) => r.id)])];
  }
  if (data.preferredDifficulty) {
    data.preferences = { ...(data.preferences || {}), defaultDifficulty: data.preferredDifficulty };
  }

  // Validate referenced catalog ids exist.
  if (data.courseId) {
    const course = await prisma.course.findUnique({ where: { id: data.courseId } });
    if (!course) throw new ApiError("Selected course does not exist.", 400);
  }
  if (data.domainIds?.length) {
    const count = await prisma.domain.count({ where: { id: { in: data.domainIds } } });
    if (count !== new Set(data.domainIds).size) {
      throw new ApiError("One or more selected domains do not exist.", 400);
    }
  }

  await prisma.$transaction(async (tx) => {
    if (data.name !== undefined) {
      await tx.user.update({ where: { id: user.id }, data: { name: data.name } });
    }
    await tx.profile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        college: data.college ?? null,
        courseId: data.courseId ?? null,
        year: data.year ?? null,
        bio: data.bio ?? null,
        github: data.github ?? null,
        linkedin: data.linkedin ?? null,
      },
      update: {
        ...(data.college !== undefined && { college: data.college }),
        ...(data.courseId !== undefined && { courseId: data.courseId }),
        ...(data.year !== undefined && { year: data.year }),
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.github !== undefined && { github: data.github }),
        ...(data.linkedin !== undefined && { linkedin: data.linkedin }),
      },
    });

    if (data.domainIds) {
      const unique = [...new Set(data.domainIds)];
      await tx.userDomain.deleteMany({ where: { userId: user.id } });
      if (unique.length) {
        await tx.userDomain.createMany({
          data: unique.map((domainId) => ({ userId: user.id, domainId })),
          skipDuplicates: true,
        });
      }
    }

    if (data.preferences) {
      for (const [key, value] of Object.entries(data.preferences)) {
        await tx.userPreference.upsert({
          where: { userId_key: { userId: user.id, key } },
          create: { userId: user.id, key, value },
          update: { value },
        });
      }
    }
  });

  return ok({ ...(await loadProfile(user.id)), message: "Profile saved." });
});

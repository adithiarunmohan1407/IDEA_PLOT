// ============================================================
// GET /api/auth/me — current session, profile, domains,
// preferences and dashboard statistics.
// This is the endpoint the client uses to restore login state
// on every device (no credentials are stored in the browser).
// ============================================================
import { prisma } from "@/lib/db";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { handler, ok, fail } from "@/lib/responses";
import { getUsage } from "@/lib/ai";

export const dynamic = "force-dynamic";

function shapeUser(user) {
  const prefs = {};
  for (const p of user.preferences ?? []) prefs[p.key] = p.value;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isAdmin: isAdmin(user),
    createdAt: user.createdAt,
    profile: user.profile
      ? {
          college: user.profile.college,
          courseId: user.profile.courseId,
          course: user.profile.course
            ? {
                id: user.profile.course.id,
                name: user.profile.course.name,
                slug: user.profile.course.slug,
              }
            : null,
          year: user.profile.year,
          bio: user.profile.bio,
          github: user.profile.github,
          linkedin: user.profile.linkedin,
          updatedAt: user.profile.updatedAt,
        }
      : null,
    domains: (user.domains ?? []).map((d) => ({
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
  const user = await getSessionUser();
  if (!user) return fail("Not logged in.", 401);

  const [saved, shortlisted, generated, recommendations, usage] = await Promise.all([
    prisma.savedProject.count({ where: { userId: user.id } }),
    prisma.shortlist.count({ where: { userId: user.id } }),
    prisma.projectIdea.count({ where: { createdById: user.id } }),
    prisma.recommendation.count({ where: { userId: user.id } }),
    getUsage(user.id),
  ]);

  const shaped = shapeUser(user);

  return ok({
    user: shaped,
    stats: {
      saved,
      shortlisted,
      generated,
      recommendations,
      aiUsedToday: usage.used,
      aiLimit: usage.limit,
      aiRemaining: usage.remaining,
    },
  });
});

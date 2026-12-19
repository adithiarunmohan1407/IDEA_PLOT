// ============================================================
// GET /api/catalog — courses, TECHNOLOGY + LANGUAGE + CATEGORY
// metadata and the user's course-specific domain collection.
// AUTH REQUIRED: catalog metadata drives the logged-in flow
// only; logged-out visitors never receive collection data.
// ============================================================
import { ok, handler } from "@/lib/responses";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const GET = handler(async () => {
  const user = await requireUser();
  if (!user) return ok({ error: "AUTH_REQUIRED", message: "Sign in to continue." }, { status: 401 });

  const [courses, domains, technologies, categories, languages, myCourse, counts] = await Promise.all([
    prisma.course.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, icon: true, description: true },
    }),
    prisma.domain.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, icon: true, color: true, description: true },
    }),
    prisma.technology.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, category: true } }),
    prisma.projectIdea.findMany({
      where: { category: { not: null } },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
    prisma.projectIdea.findMany({
      where: { languages: { isEmpty: false } },
      select: { languages: true },
      distinct: ["languages"],
    }),
    user.profile?.courseId
      ? prisma.course.findUnique({ where: { id: user.profile.courseId } })
      : user.preferences?.course
        ? prisma.course.findFirst({
            where: { OR: [{ name: { equals: user.preferences.course, mode: "insensitive" } }, { slug: user.preferences.course }] },
          })
        : null,
    prisma.projectIdea.groupBy({ by: ["domainId"], _count: { _all: true } }),
  ]);

  // course → domain collection (join table: different courses get different lists)
  const links = await prisma.courseDomain.findMany({ select: { courseId: true, domainId: true } });
  const domainByCourse = {};
  for (const l of links) {
    (domainByCourse[l.courseId] ||= []).push(l.domainId);
  }

  const domainCounts = {};
  for (const row of counts) domainCounts[row.domainId] = row._count._all;

  const languageSet = new Set();
  for (const row of languages) {
    for (const l of row.languages || []) languageSet.add(l);
  }

  const courseMap = new Map(domains.map((d) => [d.id, d]));
  const collectionIds = myCourse ? domainByCourse[myCourse.id] || [] : [];
  const collectionSet = new Set(collectionIds);

  // The user's OWN picks (UserDomain), filtered against the current
  // course collection → changing course hides stale selections.
  const picked = (user.domains || []).map((u) => u.domain).filter(Boolean);
  const myDomains = myCourse
    ? picked.filter((d) => collectionSet.has(d.id))
    : picked;

  return ok({
    authenticated: true,
    courses,
    allDomains: domains,
    myCourse: myCourse || null,
    // full course collection (onboarding step 2)
    courseDomains: collectionIds.map((id) => courseMap.get(id)).filter(Boolean),
    // the user's valid picks (explore domain cards)
    myDomains,
    domainsByCourse: domainByCourse,
    domainCounts,
    technologies,
    languages: [...languageSet].sort(),
    categories: categories.map((c) => c.category).filter(Boolean),
    difficulties: ["Easy", "Medium", "Hard"],
  });
});

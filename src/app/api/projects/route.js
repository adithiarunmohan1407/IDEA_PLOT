// ============================================================
// GET /api/projects — paginated project list
// AUTH REQUIRED (server-side; unauthenticated callers get 401)
// Filters: domain, difficulty, technology, language, category,
//          search (q), source, mine
// Pagination: page (1-based), pageSize (12 default, max 24)
// ============================================================
import { ok, handler } from "@/lib/responses";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const GET = handler(async (request) => {
  const user = await requireUser();
  if (!user) return ok({ error: "AUTH_REQUIRED", message: "Sign in to browse projects." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const pageSize = Math.min(24, Math.max(6, Number(searchParams.get("pageSize") || 12) || 12));
  const domainId = searchParams.get("domainId");
  const difficulty = searchParams.get("difficulty");
  const technology = searchParams.get("technology");
  const language = searchParams.get("language");
  const category = searchParams.get("category");
  const q = (searchParams.get("q") || "").trim();
  const source = searchParams.get("source");
  const mine = searchParams.get("mine") === "1";
  const recommended = searchParams.get("recommended") === "1";

  const where = {};
  if (domainId) where.domainId = domainId;
  if (difficulty && ["Easy", "Medium", "Hard"].includes(difficulty)) where.difficulty = difficulty;
  if (source && ["seed", "ai"].includes(source)) where.source = source;
  if (category) where.category = category;
  if (language) where.languages = { has: language };
  if (technology) {
    where.technologies = { some: { technology: { name: technology } } };
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { tagline: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { detail: { problemStatement: { contains: q, mode: "insensitive" } } },
    ];
  }
  if (mine) {
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { savedBy: { some: { userId: user.id } } },
          { shortlistedBy: { some: { userId: user.id } } },
        ],
      },
    ];
  }
  if (recommended) {
    const rec = await prisma.recommendation.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { items: { select: { projectId: true } } },
    });
    const ids = (rec?.items || []).map((i) => i.projectId);
    if (!ids.length) return ok({ projects: [], total: 0, page, hasMore: false, pageSize });
    where.id = { in: ids };
  }

  const [total, rows] = await Promise.all([
    prisma.projectIdea.count({ where }),
    prisma.projectIdea.findMany({
      where,
      orderBy: [{ source: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        detail: { select: { keyFeatures: true, skills: true } },
        domain: { select: { name: true, icon: true, color: true, slug: true } },
        technologies: { include: { technology: { select: { name: true } } } },
        savedBy: { where: { userId: user.id }, select: { userId: true } },
        shortlistedBy: { where: { userId: user.id }, select: { userId: true } },
      },
    }),
  ]);

  const projects = rows.map((p) => ({
    id: p.id,
    title: p.title,
    tagline: p.tagline,
    description: p.description,
    difficulty: p.difficulty,
    category: p.category,
    languages: p.languages,
    estimatedHours: p.estimatedHours,
    source: p.source,
    domain: p.domain,
    course: p.courseId,
    technologies: p.technologies.map((t) => t.technology.name),
    keyFeatures: p.detail?.keyFeatures || [],
    skills: p.detail?.skills || [],
    isSaved: (p.savedBy || []).length > 0,
    isShortlisted: (p.shortlistedBy || []).length > 0,
    createdAt: p.createdAt,
  }));

  return ok({
    projects,
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  });
});

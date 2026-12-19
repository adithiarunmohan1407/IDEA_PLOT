// ============================================================
// GET  /api/admin/domains — admin overview (courses + counts)
// POST /api/admin/domains — add a domain to a course collection
// Admin-only: role 'admin' or email in ADMIN_EMAILS.
// New domains are created once and LINKED to the course via
// CourseDomain — no duplicate domain rows are ever created.
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser, isAdmin } from "@/lib/auth";
import { createDomainSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const GET = handler(async () => {
  const user = await requireUser();
  if (!isAdmin(user)) throw new ApiError("Admin access required.", 403);

  const [courses, domainCount, linkCount, projectCount] = await Promise.all([
    prisma.course.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { domains: true } } },
    }),
    prisma.domain.count(),
    prisma.courseDomain.count(),
    prisma.projectIdea.count(),
  ]);

  return ok({
    courses: courses.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      domainCount: c._count.domains,
    })),
    stats: { domains: domainCount, links: linkCount, projects: projectCount },
  });
});

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  if (!isAdmin(user)) throw new ApiError("Admin access required.", 403);

  const body = await readBody(request, createDomainSchema);
  const s = slugify(body.name);

  // find or create the single domain row (case-insensitive)
  let domain = await prisma.domain.findFirst({
    where: { OR: [{ slug: s }, { name: { equals: body.name, mode: "insensitive" } }] },
  });
  if (!domain) {
    domain = await prisma.domain.create({
      data: {
        name: body.name.trim(),
        slug: s,
        icon: "💡",
        color: "#7C5CFF",
        description: body.description || `Projects under ${body.name.trim()}`,
      },
    });
  }

  // link to the course collection when a course is given
  let linked = false;
  if (body.courseSlug) {
    const course = await prisma.course.findFirst({
      where: { OR: [{ slug: body.courseSlug }, { name: { equals: body.courseSlug, mode: "insensitive" } }] },
    });
    if (!course) throw new ApiError("Course not found.", 404);
    const existingLink = await prisma.courseDomain.findUnique({
      where: { courseId_domainId: { courseId: course.id, domainId: domain.id } },
    });
    if (!existingLink) {
      await prisma.courseDomain.create({ data: { courseId: course.id, domainId: domain.id } });
      linked = true;
    }
  }

  return ok(
    {
      domain: { id: domain.id, name: domain.name, slug: domain.slug, icon: domain.icon, color: domain.color },
      linked,
      message: linked
        ? `"${domain.name}" added to the course collection.`
        : `"${domain.name}" already exists${body.courseSlug ? " and is already linked" : ""}.`,
    },
    { status: linked || !body.courseSlug ? 200 : 200 }
  );
});

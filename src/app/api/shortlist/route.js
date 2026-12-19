// ============================================================
// GET  /api/shortlist — the user's shortlisted projects
// POST /api/shortlist — add a project to the shortlist
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { shortlistSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

const include = {
  project: {
    include: {
      domain: true,
      technologies: { include: { technology: true } },
      detail: { select: { projectId: true } },
    },
  },
};

export const GET = handler(async () => {
  const user = await requireUser();
  const rows = await prisma.shortlist.findMany({
    where: { userId: user.id },
    include,
    orderBy: { createdAt: "desc" },
  });

  return ok({
    items: rows.map((r) => ({
      projectId: r.projectId,
      note: r.note,
      addedAt: r.createdAt,
      project: {
        id: r.project.id,
        title: r.project.title,
        tagline: r.project.tagline,
        description: r.project.description,
        difficulty: r.project.difficulty,
        source: r.project.source,
        estimatedHours: r.project.estimatedHours,
        domain: r.project.domain,
        technologies: r.project.technologies.map((t) => ({
          name: t.technology.name,
          purpose: t.purpose,
        })),
        hasDetail: Boolean(r.project.detail),
      },
    })),
  });
});

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { projectId, note } = await readBody(request, shortlistSchema);

  const project = await prisma.projectIdea.findUnique({ where: { id: projectId } });
  if (!project) throw new ApiError("Project not found.", 404);

  await prisma.shortlist.upsert({
    where: { userId_projectId: { userId: user.id, projectId } },
    create: { userId: user.id, projectId, note: note ?? null },
    update: { ...(note !== undefined && { note }) },
  });

  return ok({ message: "Added to shortlist." }, { status: 201 });
});

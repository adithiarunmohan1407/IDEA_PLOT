// ============================================================
// GET  /api/saved — the user's saved (bookmarked) projects
// POST /api/saved — save a project
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { shortlistSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const user = await requireUser();
  const rows = await prisma.savedProject.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      project: {
        include: {
          domain: true,
          technologies: { include: { technology: true } },
          detail: { select: { projectId: true } },
        },
      },
    },
  });

  return ok({
    items: rows.map((r) => ({
      projectId: r.projectId,
      savedAt: r.createdAt,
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
  const { projectId } = await readBody(request, shortlistSchema);

  const project = await prisma.projectIdea.findUnique({ where: { id: projectId } });
  if (!project) throw new ApiError("Project not found.", 404);

  await prisma.savedProject.upsert({
    where: { userId_projectId: { userId: user.id, projectId } },
    create: { userId: user.id, projectId },
    update: {},
  });

  return ok({ message: "Saved." }, { status: 201 });
});

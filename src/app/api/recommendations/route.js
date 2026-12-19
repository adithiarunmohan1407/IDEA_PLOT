// ============================================================
// GET  /api/recommendations — saved AI recommendation sets
// POST /api/recommendations — save an AI result the user chose
//      to keep (title + prompt context + payload + linked ideas)
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { saveRecommendationSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const user = await requireUser();
  const rows = await prisma.recommendation.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          project: {
            select: {
              id: true,
              title: true,
              difficulty: true,
              domain: { select: { id: true, name: true, icon: true, color: true } },
            },
          },
        },
      },
    },
  });

  return ok({
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      type: r.type,
      prompt: r.prompt,
      content: r.content,
      createdAt: r.createdAt,
      projects: r.items.map((i) => i.project),
    })),
  });
});

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const body = await readBody(request, saveRecommendationSchema);

  let linkedIds = [];
  if (body.projectIds?.length) {
    const found = await prisma.projectIdea.findMany({
      where: { id: { in: body.projectIds } },
      select: { id: true },
    });
    linkedIds = found.map((p) => p.id);
  }

  const rec = await prisma.recommendation.create({
    data: {
      userId: user.id,
      title: body.title,
      type: body.type ?? "idea-set",
      prompt: body.prompt ?? undefined,
      content: body.content ?? undefined,
      items: linkedIds.length
        ? { create: linkedIds.map((projectId) => ({ projectId })) }
        : undefined,
    },
  });

  return ok({ id: rec.id, message: "Recommendation saved." }, { status: 201 });
});

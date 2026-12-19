// ============================================================
// POST /api/ai/compare — AI comparison of 2–3 projects
// Response shape: { comparison: { summary, criteria[], bestFor, recommendation }, projects[] }
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { compareSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";
import { compareProjects, getUsage, AiError } from "@/lib/ai";

export const dynamic = "force-dynamic";

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { projectIds } = await readBody(request, compareSchema);

  const uniqueIds = [...new Set(projectIds)];
  const projects = await prisma.projectIdea.findMany({
    where: { id: { in: uniqueIds } },
    include: { domain: true, technologies: { include: { technology: true } } },
  });

  if (projects.length < 2) {
    throw new ApiError("Could not find enough projects to compare.", 400);
  }

  // Keep the client's ordering for stable rendering.
  const ordered = uniqueIds
    .map((id) => projects.find((p) => p.id === id))
    .filter(Boolean);

  try {
    const { comparison } = await compareProjects({
      projectIds: ordered.map((p) => p.id),
      userId: user.id,
    });

    return ok({
      comparison,
      projects: ordered.map((p) => ({
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        domain: p.domain,
        technologies: p.technologies.map((t) => t.technology.name),
      })),
      usage: await getUsage(user.id),
    });
  } catch (err) {
    if (err instanceof AiError) {
      if (err.code === "AI_DAILY_LIMIT_REACHED") {
        return ok({ error: "AI_DAILY_LIMIT_REACHED", message: "Daily AI limit reached — try again tomorrow." }, { status: 429 });
      }
      return ok({ error: "AI_UNAVAILABLE", message: "The AI service is unavailable right now — no comparison was produced." + " See docs/ENVIRONMENT.md to configure AI_API_KEY." }, { status: 503 });
    }
    throw err;
  }
});

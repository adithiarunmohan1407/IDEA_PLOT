// ============================================================
// POST /api/projects/[id]/details — expand a project into its
// full brief with the AI (cached in ProjectDetail afterwards).
// Usage is charged to the per-user daily AI cap. Provider
// failure → 503 (never a half-written or fabricated brief).
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handler, ok, ApiError, assertSameOrigin } from "@/lib/responses";
import { expandProject, getUsage, AiError } from "@/lib/ai";

export const dynamic = "force-dynamic";

function shapeDetail(d) {
  if (!d) return null;
  return {
    problemStatement: d.problemStatement,
    proposedSolution: d.proposedSolution,
    fullDescription: d.fullDescription,
    objectives: d.objectives,
    keyFeatures: d.keyFeatures,
    implementationApproach: d.implementationApproach,
    expectedOutcome: d.expectedOutcome,
    applications: d.applications,
    futureEnhancements: d.futureEnhancements,
    skills: d.skills,
    frameworks: d.frameworks,
    tools: d.tools,
    milestones: d.milestones,
    careerRelevance: d.careerRelevance,
    tips: d.tips,
    generatedAt: d.generatedAt,
  };
}

export const POST = handler(async (request, { params }) => {
  assertSameOrigin(request);
  const { id } = await params;
  const user = await requireUser();

  const project = await prisma.projectIdea.findUnique({
    where: { id },
    include: { domain: true, detail: true, technologies: { include: { technology: true } } },
  });
  if (!project) throw new ApiError("Project not found.", 404);

  // Already expanded (seed data or a previous AI call) — serve from the DB.
  if (project.detail) {
    return ok({
      cached: true,
      detail: shapeDetail(project.detail),
      usage: await getUsage(user.id),
    });
  }

  try {
    const { project: fresh } = await expandProject({
      userId: user.id,
      projectId: project.id,
      title: project.title,
      description: project.description,
      domain: project.domain?.name,
      course: user.profile?.course?.name || null,
      difficulty: project.difficulty,
      techStack: project.technologies.map((t) => t.technology.name),
    });

    const techRows = await prisma.projectTechnology.findMany({
      where: { projectId: project.id },
      include: { technology: { select: { name: true } } },
    });
    return ok({
      cached: false,
      detail: shapeDetail(fresh.detail),
      technologies: techRows.map((t) => ({ name: t.technology.name, purpose: t.purpose || null })),
      usage: await getUsage(user.id),
      message: "Full project brief generated.",
    });
  } catch (err) {
    if (err instanceof AiError) {
      if (err.code === "AI_DAILY_LIMIT_REACHED") {
        return ok(
          { error: "AI_DAILY_LIMIT_REACHED", message: "Daily AI limit reached — this brief will stay available tomorrow." }, { status: 429 });
      }
      return ok(
        { error: "AI_UNAVAILABLE", message: "The AI service is unavailable right now — no brief was generated." + " See docs/ENVIRONMENT.md to configure AI_API_KEY." }, { status: 503 });
    }
    throw err;
  }
});

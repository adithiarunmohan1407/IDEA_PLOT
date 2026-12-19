// ============================================================
// GET /api/projects/[id] — one project with full details
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handler, ok, ApiError } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const GET = handler(async (request, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const project = await prisma.projectIdea.findUnique({
    where: { id },
    include: {
      domain: true,
      course: true,
      detail: true,
      technologies: { include: { technology: true } },
    },
  });

  if (!project) throw new ApiError("Project not found.", 404);

  const [saved, shortlisted] = await Promise.all([
    prisma.savedProject.findUnique({
      where: { userId_projectId: { userId: user.id, projectId: project.id } },
    }),
    prisma.shortlist.findUnique({
      where: { userId_projectId: { userId: user.id, projectId: project.id } },
    }),
  ]);

  return ok({
    project: {
      id: project.id,
      title: project.title,
      tagline: project.tagline,
      description: project.description,
      difficulty: project.difficulty,
      category: project.category,
      languages: project.languages,
      source: project.source,
      estimatedHours: project.estimatedHours,
      courseLevel: project.courseLevel,
      createdAt: project.createdAt,
      domain: project.domain,
      course: project.course ? { id: project.course.id, name: project.course.name } : null,
      technologies: project.technologies.map((t) => ({
        name: t.technology.name,
        purpose: t.purpose,
      })),
      detail: project.detail
        ? {
            problemStatement: project.detail.problemStatement,
            proposedSolution: project.detail.proposedSolution,
            fullDescription: project.detail.fullDescription,
            objectives: project.detail.objectives,
            keyFeatures: project.detail.keyFeatures,
            implementationApproach: project.detail.implementationApproach,
            expectedOutcome: project.detail.expectedOutcome,
            applications: project.detail.applications,
            futureEnhancements: project.detail.futureEnhancements,
            skills: project.detail.skills,
            frameworks: project.detail.frameworks,
            tools: project.detail.tools,
            milestones: project.detail.milestones,
            careerRelevance: project.detail.careerRelevance,
            tips: project.detail.tips,
            generatedAt: project.detail.generatedAt,
          }
        : null,
      isSaved: Boolean(saved),
      isShortlisted: Boolean(shortlisted),
    },
  });
});

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import IdeaClient from "./IdeaClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const p = await prisma.projectIdea.findUnique({
      where: { id },
      select: { title: true, tagline: true, description: true },
    });
    if (!p) return { title: "Project not found" };
    return { title: p.title, description: p.tagline || p.description.slice(0, 180) };
  } catch {
    return { title: "Project" };
  }
}

export default async function IdeaPage({ params }) {
  const { id } = await params;
  const user = await requireUserPage();

  const project = await prisma.projectIdea.findUnique({
    where: { id },
    include: {
      domain: true,
      course: true,
      detail: true,
      technologies: { include: { technology: true } },
    },
  });

  if (!project) notFound();

  const [savedRow, shortRow] = await Promise.all([
    prisma.savedProject.findUnique({
      where: { userId_projectId: { userId: user.id, projectId: project.id } },
    }),
    prisma.shortlist.findUnique({
      where: { userId_projectId: { userId: user.id, projectId: project.id } },
    }),
  ]);

  const related = await prisma.projectIdea.findMany({
    where: { domainId: project.domainId, id: { not: project.id } },
    take: 3,
    orderBy: { createdAt: "desc" },
    include: { domain: true, technologies: { include: { technology: true } } },
  });

  const shaped = {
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
    createdAt: project.createdAt.toISOString(),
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
          generatedAt: project.detail.generatedAt?.toISOString() ?? null,
        }
      : null,
    isSaved: Boolean(savedRow),
    isShortlisted: Boolean(shortRow),
  };

  const relatedShaped = related.map((p) => ({
    id: p.id,
    title: p.title,
    tagline: p.tagline,
    description: p.description,
    difficulty: p.difficulty,
    source: p.source,
    estimatedHours: p.estimatedHours,
    domain: p.domain,
    technologies: p.technologies.map((t) => ({ name: t.technology.name, purpose: t.purpose })),
    hasDetail: Boolean(p.detail),
    isSaved: false,
    isShortlisted: false,
  }));

  return (
    <div className="container">
      <IdeaClient project={shaped} related={relatedShaped} />
    </div>
  );
}

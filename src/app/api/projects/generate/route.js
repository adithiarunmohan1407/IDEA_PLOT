// ============================================================
// POST /api/projects/generate — AI project idea generation (v2)
// ------------------------------------------------------------
// • course + domain + difficulty drive the generation prompt
// • batch size clamped to AI_BATCH_SIZE (3..10) — never hundreds
// • duplicate check before save (DB unique + fuzzy title match)
// • every idea is stored WITH its full detail brief
// • usage counted against the per-user daily AI cap
// • provider failure → 503, no fabricated ideas are returned
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { generateIdeasSchema } from "@/lib/validation";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";
import { generateIdeas, getUsage, AiError } from "@/lib/ai";

export const dynamic = "force-dynamic";

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const body = await readBody(request, generateIdeasSchema);

  const domain = await prisma.domain.findUnique({ where: { id: body.domainId } });
  if (!domain) throw new ApiError("Pick a valid domain for your course.", 400);

  // difficulty: request → saved preference → Medium
  const prefDifficulty = user.preferences?.find((p) => p.key === "defaultDifficulty")?.value;
  let difficulty = body.difficulty || prefDifficulty || "Medium";
  if (!["Easy", "Medium", "Hard"].includes(difficulty)) difficulty = "Medium";

  const courseName =
    user.profile?.course?.name || body.course || null;

  try {
    const result = await generateIdeas({
      userId: user.id,
      course: courseName,
      domain: domain.name,
      difficulty,
      count: body.count,
      language: body.language || user.preferences?.find((p) => p.key === "defaultLanguage")?.value || null,
    });

    const usage = await getUsage(user.id);

    const projects = result.projects.map((p) => ({
      id: p.id,
      title: p.title,
      tagline: p.tagline,
      description: p.description,
      difficulty: p.difficulty,
      category: p.category,
      languages: p.languages,
      estimatedHours: p.estimatedHours,
      source: p.source,
      domain: { id: domain.id, name: domain.name, icon: domain.icon, color: domain.color, slug: domain.slug },
      technologies: [],
      keyFeatures: [],
      skills: [],
      hasDetail: true, // v2 generates the full brief alongside the idea
      isSaved: false,
      isShortlisted: false,
      createdAt: p.createdAt,
    }));

    return ok({
      projects,
      skippedDuplicates: result.skippedDuplicates,
      message: result.message,
      usage,
      difficulty,
      domain: { id: domain.id, name: domain.name },
    });
  } catch (err) {
    if (err instanceof AiError) {
      if (err.code === "AI_DAILY_LIMIT_REACHED") {
        return ok(
          { error: "AI_DAILY_LIMIT_REACHED", message: "Daily AI limit reached — try again tomorrow." }, { status: 429 });
      }
      if (err.code === "AI_RATE_LIMITED") {
        return ok({ error: "AI_RATE_LIMITED", message: "The AI provider is rate-limiting requests. Try again shortly." }, { status: 429 });
      }
      // AI_SERVICE_UNAVAILABLE / provider errors / timeouts / invalid JSON
      return ok(
        { error: "AI_UNAVAILABLE", message: "The AI service is unavailable right now — no ideas were generated. Please try again later." + " See docs/ENVIRONMENT.md to configure AI_API_KEY." }, { status: 503 });
    }
    throw err;
  }
});

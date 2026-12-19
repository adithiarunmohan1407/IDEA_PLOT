// ============================================================
// DELETE /api/recommendations/[id] — delete a saved recommendation
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handler, ok, ApiError, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const DELETE = handler(async (request, { params }) => {
  assertSameOrigin(request);
  const { id } = await params;
  const user = await requireUser();

  const result = await prisma.recommendation.deleteMany({
    where: { id, userId: user.id },
  });
  if (result.count === 0) throw new ApiError("Recommendation not found.", 404);

  return ok({ message: "Recommendation deleted." });
});

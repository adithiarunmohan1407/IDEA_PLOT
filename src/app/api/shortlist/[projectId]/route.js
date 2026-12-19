// ============================================================
// DELETE /api/shortlist/[projectId] — remove from shortlist
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handler, ok, ApiError, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const DELETE = handler(async (request, { params }) => {
  assertSameOrigin(request);
  const { projectId } = await params;
  const user = await requireUser();

  const result = await prisma.shortlist.deleteMany({
    where: { userId: user.id, projectId },
  });
  if (result.count === 0) throw new ApiError("Not on your shortlist.", 404);

  return ok({ message: "Removed from shortlist." });
});

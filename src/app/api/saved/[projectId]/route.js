// ============================================================
// DELETE /api/saved/[projectId] — unsave a project
// ============================================================
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handler, ok, ApiError, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const DELETE = handler(async (request, { params }) => {
  assertSameOrigin(request);
  const { projectId } = await params;
  const user = await requireUser();

  const result = await prisma.savedProject.deleteMany({
    where: { userId: user.id, projectId },
  });
  if (result.count === 0) throw new ApiError("Not in your saved projects.", 404);

  return ok({ message: "Removed from saved." });
});

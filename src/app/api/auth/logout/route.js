// ============================================================
// POST /api/auth/logout — revoke the current session everywhere
// ============================================================
import { destroySession } from "@/lib/auth";
import { handler, ok, assertSameOrigin } from "@/lib/responses";

export const dynamic = "force-dynamic";

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  await destroySession();
  return ok({ message: "Logged out successfully." });
});

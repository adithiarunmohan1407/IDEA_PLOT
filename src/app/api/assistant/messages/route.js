// ============================================================
// POST /api/assistant/messages — STRICTLY restricted assistant
// ------------------------------------------------------------
// Server-side three-stage gate (assistant-gate.js) runs BEFORE
// any AI call:
//   deny-list  → exact refusal, no AI spend
//   allow-list → project-related vocabulary → AI reply
//   AI judge   → ambiguous messages; fail-closed (reject)
// Layer 2: the reply system prompt re-enforces scope and the
// exact refusal sentence.
// Rejections return EXACTLY: "Sorry, I can't process this like that."
// ============================================================
import { requireUser } from "@/lib/auth";
import { handler, readBody, ok, assertSameOrigin, ApiError } from "@/lib/responses";
import { assistantMessageSchema } from "@/lib/validation";
import { gateAssistantMessage, REJECTION } from "@/lib/assistant-gate";
import { assistantReply, getUsage, AiError } from "@/lib/ai";

export const dynamic = "force-dynamic";

export const POST = handler(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { message, history } = await readBody(request, assistantMessageSchema);

  // ---- Stage 1: backend intent gate (also logs usage) ----
  let verdict;
  try {
    verdict = await gateAssistantMessage(user.id, message);
  } catch (err) {
    if (err instanceof AiError && err.code === "AI_DAILY_LIMIT_REACHED") {
      return ok({ error: "AI_DAILY_LIMIT_REACHED", message: "Daily AI limit reached — the assistant resumes tomorrow." }, { status: 429 });
    }
    throw err;
  }

  if (!verdict.allowed) {
    // EXACT refusal string — nothing before, nothing after
    return ok({ reply: REJECTION, rejected: true, source: verdict.source });
  }

  // ---- Stage 2: scoped reply ----
  try {
    const reply = await assistantReply({
      userId: user.id,
      message,
      history: Array.isArray(history) ? history : [],
    });
    return ok({ reply, rejected: false, source: verdict.source, usage: await getUsage(user.id) });
  } catch (err) {
    if (err instanceof AiError) {
      if (err.code === "AI_DAILY_LIMIT_REACHED") {
        return ok({ error: "AI_DAILY_LIMIT_REACHED", message: "Daily AI limit reached — the assistant resumes tomorrow." }, { status: 429 });
      }
      // Provider failed AFTER the gate approved the message → be honest,
      // never invent an answer.
      return ok({ error: "AI_UNAVAILABLE", message: "The AI service is unavailable right now. Please try again shortly." + " See docs/ENVIRONMENT.md to configure AI_API_KEY." }, { status: 503 });
    }
    throw err;
  }
});

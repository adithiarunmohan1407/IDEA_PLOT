// ============================================================
// /assistant — server-side login gate; the assistant is only
// available to signed-in students.
// ============================================================
import { requireUserPage } from "@/lib/auth";
import AssistantClient from "./AssistantClient";

export const metadata = {
  title: "Project assistant — IDEA PLOT",
};

export default async function AssistantPage() {
  await requireUserPage();
  return <AssistantClient />;
}

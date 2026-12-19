// ============================================================
// /onboarding — server-side login gate (course + domain setup
// is part of the authenticated flow).
// ============================================================
import { requireUserPage } from "@/lib/auth";
import OnboardingClient from "./OnboardingClient";

export const metadata = {
  title: "Set up your profile — IDEA PLOT",
};

export default async function OnboardingPage() {
  await requireUserPage();
  return <OnboardingClient />;
}

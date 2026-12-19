// ============================================================
// /explore — server-side login gate. Logged-out visitors are
// redirected to /login before any project data is loaded; the
// API enforces the same rule independently (401).
// ============================================================
import { requireUserPage } from "@/lib/auth";
import ExploreClient from "./ExploreClient";

export const metadata = {
  title: "Explore project ideas — IDEA PLOT",
};

export default async function ExplorePage() {
  await requireUserPage();
  return <ExploreClient />;
}

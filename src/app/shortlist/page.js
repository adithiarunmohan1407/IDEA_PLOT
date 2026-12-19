// ============================================================
// /shortlist — server-side login gate (shortlist/saved data is
// private to the signed-in account; APIs enforce 401 too).
// ============================================================
import { requireUserPage } from "@/lib/auth";
import ShortlistClient from "./ShortlistClient";

export const metadata = {
  title: "Shortlist & saved — IDEA PLOT",
};

export default async function ShortlistPage() {
  await requireUserPage();
  return <ShortlistClient />;
}

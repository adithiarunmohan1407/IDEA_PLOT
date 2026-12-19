// ============================================================
// /admin — admin-only console (server-side gate: role 'admin'
// or email in ADMIN_EMAILS; everyone else is redirected).
// ============================================================
import { requireAdminPage } from "@/lib/auth";
import AdminClient from "./AdminClient";

export const metadata = {
  title: "Admin console — IDEA PLOT",
};

export default async function AdminPage() {
  await requireAdminPage();
  return <AdminClient />;
}

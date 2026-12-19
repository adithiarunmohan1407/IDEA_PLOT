import { requireUserPage } from "@/lib/auth";
import ProfileClient from "./ProfileClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile & settings" };

export default async function ProfilePage() {
  await requireUserPage();
  return <ProfileClient />;
}

import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MainDashboard } from "@/components/MainDashboard";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return <MainDashboard user={user} />;
}

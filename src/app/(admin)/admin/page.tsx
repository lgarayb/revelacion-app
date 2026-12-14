import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isAdminSession } from "@/lib/auth";
import { getDashboardData, type DashboardData } from "@/lib/admin/dashboard";
import DashboardClient from "@/components/admin/DashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | Revelación Admin",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!isAdminSession(session)) {
    redirect("/api/auth/signin?callbackUrl=/admin");
  }

  let data: DashboardData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getDashboardData();
  } catch (error) {
    console.error("[Admin Dashboard] Error cargando datos:", error);
    errorMessage =
      "No se pudieron cargar los datos. Revisa la conexión a MongoDB e intenta de nuevo.";
  }

  return (
    <DashboardClient
      data={data}
      errorMessage={errorMessage}
      adminName={session?.user?.name ?? null}
    />
  );
}
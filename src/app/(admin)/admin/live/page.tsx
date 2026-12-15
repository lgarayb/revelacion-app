import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isAdminSession } from "@/lib/auth";
import { getLiveOperations, type LiveData } from "@/lib/admin/live";
import LiveClient from "@/components/admin/LiveClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Torre de Control | Revelación Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLivePage() {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    redirect("/api/auth/signin?callbackUrl=/admin/live");
  }

  let data: LiveData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getLiveOperations();
  } catch (error) {
    console.error("[Torre de Control] Error cargando datos:", error);
    errorMessage = "No se pudieron cargar las operaciones. Intenta de nuevo.";
  }

  return <LiveClient data={data} errorMessage={errorMessage} />;
}
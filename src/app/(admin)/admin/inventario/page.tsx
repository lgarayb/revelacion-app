import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isAdminSession } from "@/lib/auth";
import { getInventory, type InventoryData } from "@/lib/admin/inventory";
import InventoryClient from "@/components/admin/InventoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inventario | Revelación Admin",
  robots: { index: false, follow: false },
};

export default async function AdminInventarioPage() {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    redirect("/api/auth/signin?callbackUrl=/admin/inventario");
  }

  let data: InventoryData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getInventory();
  } catch (error) {
    console.error("[Inventario] Error cargando datos:", error);
    errorMessage = "No se pudo cargar el inventario. Intenta de nuevo.";
  }

  return <InventoryClient data={data} errorMessage={errorMessage} />;
}
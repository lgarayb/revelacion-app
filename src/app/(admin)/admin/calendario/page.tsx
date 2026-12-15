import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isAdminSession } from "@/lib/auth";
import {
  getCalendarMonth,
  isValidMonthKey,
  todayKeyCdmx,
  type CalendarMonthData,
} from "@/lib/admin/calendar";
import CalendarClient from "@/components/admin/CalendarClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calendario | Revelación Admin",
  robots: { index: false, follow: false },
};

interface CalendarioPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminCalendarioPage({ searchParams }: CalendarioPageProps) {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    redirect("/api/auth/signin?callbackUrl=/admin/calendario");
  }

  const query = await searchParams;
  const monthKey = isValidMonthKey(query.mes) ? query.mes : todayKeyCdmx().slice(0, 7);

  let data: CalendarMonthData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getCalendarMonth(monthKey);
  } catch (error) {
    console.error("[Calendario] Error cargando eventos:", error);
    errorMessage = "No se pudieron cargar los eventos. Intenta de nuevo.";
  }

  return <CalendarClient key={monthKey} monthKey={monthKey} data={data} errorMessage={errorMessage} />;
}
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions, isAdminSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Booking, { type EventStatus } from "@/models/Booking";
import Package from "@/models/Package";
import Secret from "@/models/Secret";
import { formatBookingDate } from "@/lib/booking-dates";
import { getRevealWindow } from "@/lib/medical/reveal-window";
import CrewEventClient, {
  type CrewEventData,
  type MedicalState,
} from "@/components/crew/CrewEventClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cuadrilla | Revelación",
  robots: { index: false, follow: false, nocache: true },
};

interface CuadrillaPageProps {
  params: Promise<{ eventoId: string }>;
}

const PAID_STATUSES = ["anticipo_pagado", "pagado"];

function readString(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export default async function CuadrillaPage({ params }: CuadrillaPageProps) {
  const { eventoId } = await params;

  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    redirect(`/api/auth/signin?callbackUrl=/cuadrilla/${eventoId}`);
  }

  if (!mongoose.isValidObjectId(eventoId)) notFound();

  await dbConnect();
  const booking = await Booking.findById(eventoId).lean();
  if (!booking) notFound();

  const [pkg, secret] = await Promise.all([
    mongoose.isValidObjectId(booking.packageId)
      ? Package.findById(booking.packageId, { name: 1, highlights: 1 }).lean()
      : null,
    Secret.findOne(
      { bookingId: booking._id, status: { $ne: "reemplazado" } },
      { status: 1, revealedAt: 1, revealedBy: 1 }
    )
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const client = (booking.clientInfo || {}) as Record<string, unknown>;
  const { dateLabel, timeLabel } = formatBookingDate(
    booking.eventDate,
    booking.eventTime
  );
  const { opensAt, closesAt } = getRevealWindow(booking.eventDate, booking.eventTime);

  const medicalState: MedicalState = !secret
    ? "sin_enlace"
    : secret.status === "pendiente"
      ? "pendiente"
      : "registrado";

  const total = Number(booking.totalAmount) || 0;
  const paid =
    Number(booking.amountPaid) > 0
      ? Number(booking.amountPaid)
      : PAID_STATUSES.includes(String(booking.paymentStatus))
        ? Number(booking.advanceAmount) || 0
        : 0;

  const data: CrewEventData = {
    bookingId: String(booking._id),
    packageName: booking.packageName || pkg?.name || "Montaje de revelación",
    highlights: (pkg?.highlights || []).slice(0, 8),
    clientName: readString(client, ["name", "nombre"]) || "Cliente",
    clientPhone: readString(client, ["phone", "telefono", "whatsapp"]),
    address:
      (typeof booking.address === "string" && booking.address.trim()) ||
      readString(client, ["address", "direccion", "eventAddress"]),
    notes: readString(client, ["notes", "notas"]),
    dateLabel,
    timeLabel,
    eventStatus: (booking.eventStatus as EventStatus) || "agendado",
    crew: typeof booking.crew === "string" ? booking.crew : null,
    balance: Math.max(total - paid, 0),
    isPaid: paid > 0,
    medicalState,
    revealedAt: secret?.revealedAt ? new Date(secret.revealedAt).toISOString() : null,
    revealOpensAt: opensAt.toISOString(),
    revealClosesAt: closesAt.toISOString(),
  };

  return <CrewEventClient data={data} />;
}
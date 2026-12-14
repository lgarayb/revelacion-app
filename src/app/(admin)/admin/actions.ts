"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { authOptions, isAdminSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Booking, { EVENT_STATUSES, type EventStatus } from "@/models/Booking";

interface ActionResult {
  ok: boolean;
  error?: string;
}

async function assertAdmin(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return isAdminSession(session) ? null : "No autorizado";
}

export async function updateEventStatus(
  bookingId: string,
  status: EventStatus
): Promise<ActionResult> {
  const authError = await assertAdmin();
  if (authError) return { ok: false, error: authError };

  if (!mongoose.isValidObjectId(bookingId)) {
    return { ok: false, error: "Reserva inválida" };
  }
  if (!EVENT_STATUSES.includes(status)) {
    return { ok: false, error: "Estado inválido" };
  }

  try {
    await dbConnect();
    const result = await Booking.updateOne(
      { _id: bookingId },
      { $set: { eventStatus: status } }
    );
    if (result.matchedCount === 0) {
      return { ok: false, error: "La reserva ya no existe" };
    }
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("updateEventStatus error:", error);
    return { ok: false, error: "No se pudo actualizar el estado" };
  }
}

export async function assignCrew(
  bookingId: string,
  crew: string
): Promise<ActionResult> {
  const authError = await assertAdmin();
  if (authError) return { ok: false, error: authError };

  if (!mongoose.isValidObjectId(bookingId)) {
    return { ok: false, error: "Reserva inválida" };
  }

  const cleanCrew = crew.trim().slice(0, 120);

  try {
    await dbConnect();
    const result = await Booking.updateOne(
      { _id: bookingId },
      cleanCrew ? { $set: { crew: cleanCrew } } : { $unset: { crew: "" } }
    );
    if (result.matchedCount === 0) {
      return { ok: false, error: "La reserva ya no existe" };
    }
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    console.error("assignCrew error:", error);
    return { ok: false, error: "No se pudo asignar la cuadrilla" };
  }
}
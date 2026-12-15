"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { authOptions, isAdminSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { createMedicalLink } from "@/lib/medical/links";
import { getEventStart } from "@/lib/booking-dates";

const PAID_STATUSES = ["anticipo_pagado", "pagado"];

interface MedicalLinkResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * Genera un enlace médico nuevo para una reserva pagada.
 * El enlace anterior (si existía y seguía pendiente) deja de funcionar.
 */
export async function regenerateMedicalLink(
  bookingId: string
): Promise<MedicalLinkResult> {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) return { ok: false, error: "No autorizado" };

  if (!mongoose.isValidObjectId(bookingId)) {
    return { ok: false, error: "Reserva inválida" };
  }

  try {
    await dbConnect();
    const booking = await Booking.findById(bookingId, {
      eventDate: 1,
      eventTime: 1,
      eventStatus: 1,
      paymentStatus: 1,
      amountPaid: 1,
    }).lean();

    if (!booking) return { ok: false, error: "La reserva no existe" };
    if (booking.eventStatus === "cancelado") {
      return { ok: false, error: "La reserva está cancelada" };
    }

    const paid =
      Number(booking.amountPaid) > 0 ||
      PAID_STATUSES.includes(String(booking.paymentStatus));
    if (!paid) {
      return { ok: false, error: "La reserva aún no tiene el anticipo pagado" };
    }

    const { start } = getEventStart(booking.eventDate, booking.eventTime);
    const url = await createMedicalLink(booking._id, start);

    if (!url) {
      return {
        ok: false,
        error: "El médico ya registró el resultado. No es necesario un enlace nuevo.",
      };
    }

    revalidatePath("/admin/live");
    return { ok: true, url };
  } catch (error) {
    console.error(
      "regenerateMedicalLink error:",
      error instanceof Error ? error.message : "desconocido"
    );
    return { ok: false, error: "No se pudo generar el enlace" };
  }
}
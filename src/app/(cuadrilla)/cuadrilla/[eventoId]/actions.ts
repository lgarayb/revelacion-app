"use server";

import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions, isAdminSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Secret from "@/models/Secret";
import { decryptValue } from "@/lib/medical/crypto";
import {
  MEDICAL_RESULT_COLORS,
  MEDICAL_RESULT_LABELS,
  isMedicalResult,
} from "@/lib/medical/results";
import { isRevealWindowOpen } from "@/lib/medical/reveal-window";

export interface RevealResult {
  ok: boolean;
  error?: string;
  headline?: string;
  colors?: ("AZUL" | "ROSA")[];
  label?: string;
}

/**
 * Descifra el resultado para la cuadrilla.
 * - Solo usuarios ADMIN (el proxy ya protege /cuadrilla).
 * - Solo dentro de la ventana del evento.
 * - Registra quién y cuándo lo vio por primera vez. Nunca escribe el resultado en logs.
 */
export async function revealResult(bookingId: string): Promise<RevealResult> {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    return { ok: false, error: "No autorizado" };
  }

  if (!mongoose.isValidObjectId(bookingId)) {
    return { ok: false, error: "Evento inválido" };
  }

  try {
    await dbConnect();

    const booking = await Booking.findById(bookingId, {
      eventDate: 1,
      eventTime: 1,
      eventStatus: 1,
    }).lean();

    if (!booking) return { ok: false, error: "El evento no existe" };
    if (booking.eventStatus === "cancelado") {
      return { ok: false, error: "Este evento está cancelado" };
    }
    if (!isRevealWindowOpen(booking.eventDate, booking.eventTime)) {
      return {
        ok: false,
        error: "El resultado solo se puede ver el día del evento (desde 4 h antes).",
      };
    }

    const secret = await Secret.findOne(
      { bookingId: booking._id, status: { $in: ["registrado", "revelado"] } },
      { encryptedResult: 1, status: 1, revealedAt: 1 }
    ).lean();

    if (!secret?.encryptedResult) {
      return { ok: false, error: "El médico todavía no registra el resultado." };
    }

    const value = decryptValue(secret.encryptedResult, String(booking._id));
    if (!isMedicalResult(value)) {
      return { ok: false, error: "El resultado guardado no es válido. Contacta al administrador." };
    }

    const viewer = session?.user?.email || session?.user?.name || "admin";
    const now = new Date();

    // Primera consulta: se registra quién y cuándo
    await Secret.updateOne(
      { _id: secret._id, revealedAt: { $exists: false } },
      { $set: { status: "revelado", revealedAt: now, revealedBy: viewer } }
    );

    console.info(
      `[cuadrilla] Resultado consultado · reserva ${booking._id} · por ${viewer} · ${now.toISOString()}`
    );

    return {
      ok: true,
      headline: MEDICAL_RESULT_COLORS[value].headline,
      colors: MEDICAL_RESULT_COLORS[value].colors,
      label: MEDICAL_RESULT_LABELS[value],
    };
  } catch (error) {
    console.error(
      "[cuadrilla] Error al revelar:",
      error instanceof Error ? error.message : "desconocido"
    );
    return { ok: false, error: "No se pudo obtener el resultado. Intenta de nuevo." };
  }
}
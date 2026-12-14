import type { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import Secret from "@/models/Secret";
import { generateToken, hashToken } from "@/lib/medical/crypto";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app"
).replace(/\/$/, "");

const MIN_VALIDITY_MS = 24 * 60 * 60 * 1000;

/**
 * Crea (o renueva) el enlace médico de una reserva y devuelve la URL.
 * - Si ya hay un resultado registrado, no crea nada y devuelve null.
 * - Si hay un enlace pendiente, lo reemplaza por uno nuevo (el anterior deja de servir).
 * El enlace vence al inicio del evento (mínimo 24 h de vigencia).
 */
export async function createMedicalLink(
  bookingId: Types.ObjectId | string,
  eventStart: Date
): Promise<string | null> {
  await dbConnect();

  const alreadyRegistered = await Secret.exists({
    bookingId,
    status: { $in: ["registrado", "revelado"] },
  });
  if (alreadyRegistered) return null;

  const token = generateToken();
  const expiresAt = new Date(
    Math.max(eventStart.getTime(), Date.now() + MIN_VALIDITY_MS)
  );

  await Secret.updateMany(
    { bookingId, status: "pendiente" },
    { $set: { status: "reemplazado" } }
  );

  await Secret.create({
    bookingId,
    tokenHash: hashToken(token),
    status: "pendiente",
    expiresAt,
  });

  return `${SITE_URL}/secreto/${token}`;
}
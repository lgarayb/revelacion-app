import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import Booking from "@/models/Booking";

// Debe coincidir con la regla de /api/stripe/create-intent
const DEFAULT_DEPOSIT_RATE = 0.5;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanString(value: unknown, max = 200): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function pickString(
  source: Record<string, unknown>,
  keys: string[],
  max = 200
): string | undefined {
  for (const key of keys) {
    const value = cleanString(source[key], max);
    if (value) return value;
  }
  return undefined;
}

/**
 * Normaliza clientInfo sin perder campos extra que envíe el formulario.
 */
function sanitizeClientInfo(raw: Record<string, unknown>) {
  const extras: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw).slice(0, 25)) {
    if (typeof value === "string" && value.trim()) {
      extras[key] = value.trim().slice(0, 500);
    }
  }

  return {
    ...extras,
    name: pickString(raw, ["name", "nombre", "fullName", "nombreCompleto"], 120),
    email: pickString(raw, ["email", "correo"], 160)?.toLowerCase(),
    phone: pickString(raw, ["phone", "telefono", "whatsapp", "celular"], 30),
    address: pickString(raw, ["address", "direccion", "ubicacion", "location"], 400),
  };
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const packageId = cleanString(body.packageId, 64) || "";
  if (!mongoose.isValidObjectId(packageId)) {
    return NextResponse.json(
      { error: "Identificador de paquete inválido" },
      { status: 400 }
    );
  }

  const eventDate = new Date(String(body.eventDate ?? ""));
  if (Number.isNaN(eventDate.getTime())) {
    return NextResponse.json(
      { error: "Selecciona una fecha válida para tu evento" },
      { status: 400 }
    );
  }

  // No se permiten fechas pasadas (margen de 1 día por zonas horarias)
  if (eventDate.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
    return NextResponse.json(
      { error: "La fecha del evento ya pasó" },
      { status: 400 }
    );
  }

  if (!isRecord(body.clientInfo)) {
    return NextResponse.json(
      { error: "Faltan los datos de contacto" },
      { status: 400 }
    );
  }

  const clientInfo = sanitizeClientInfo(body.clientInfo);
  if (!clientInfo.name || !clientInfo.phone) {
    return NextResponse.json(
      { error: "Nombre y teléfono son obligatorios" },
      { status: 400 }
    );
  }

  const eventTimeRaw = cleanString(body.eventTime, 5);
  const eventTime =
    eventTimeRaw && TIME_REGEX.test(eventTimeRaw) ? eventTimeRaw : undefined;

  try {
    await dbConnect();

    const selectedPackage = await Package.findOne({
      _id: packageId,
      isActive: true,
    }).lean();

    if (!selectedPackage) {
      return NextResponse.json(
        { error: "Paquete no encontrado" },
        { status: 404 }
      );
    }

    const totalAmount = Number(selectedPackage.basePrice) || 0;
    const configuredDeposit = Number(selectedPackage.depositPrice) || 0;
    const advanceAmount =
      configuredDeposit > 0 && configuredDeposit <= totalAmount
        ? configuredDeposit
        : Math.round(totalAmount * DEFAULT_DEPOSIT_RATE);

    const newBooking = await Booking.create({
      packageId,
      packageName: selectedPackage.name,
      clientInfo,
      eventDate,
      eventTime,
      address: cleanString(body.address, 400) || clientInfo.address,
      totalAmount,
      advanceAmount,
      amountPaid: 0,
      paymentStatus: "pendiente",
      eventStatus: "agendado",
    });

    return NextResponse.json(
      {
        success: true,
        bookingId: newBooking._id,
        advanceAmount,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creando reserva:", error);
    return NextResponse.json(
      { error: "No se pudo crear la reserva. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
import dbConnect from "@/lib/mongodb";
import Booking, { type EventStatus, type IBooking } from "@/models/Booking";
import Secret from "@/models/Secret";
import { formatBookingDate, isDateOnly } from "@/lib/booking-dates";

/**
 * Datos de la Torre de Control: eventos de hoy y mañana (hora CDMX)
 * más cualquier evento que siga "en camino" o "montando".
 */
const TIME_ZONE = "America/Mexico_City";
const PAID_STATUSES = new Set(["anticipo_pagado", "pagado"]);

export type MedicalStatus = "sin_enlace" | "pendiente" | "registrado" | "revelado";

export interface LiveOperation {
  id: string;
  packageName: string;
  clientName: string;
  clientPhone: string | null;
  address: string | null;
  dayKey: string;
  dateLabel: string;
  timeLabel: string | null;
  eventStatus: EventStatus;
  crew: string | null;
  isPaid: boolean;
  balance: number;
  medicalStatus: MedicalStatus;
  updatedAt: string | null;
}

export interface LiveData {
  generatedAt: string;
  todayKey: string;
  tomorrowKey: string;
  operations: LiveOperation[];
}

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function eventDayKey(date: Date): string {
  return isDateOnly(date) ? date.toISOString().slice(0, 10) : keyFormatter.format(date);
}

function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function readString(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export async function getLiveOperations(): Promise<LiveData> {
  await dbConnect();

  const now = new Date();
  const todayKey = keyFormatter.format(now);
  const tomorrowKey = addDays(todayKey, 1);
  // Ventana amplia en UTC; el filtro exacto por día CDMX se hace abajo
  const from = new Date(`${todayKey}T00:00:00Z`);
  const to = new Date(`${addDays(todayKey, 2)}T12:00:00Z`);

  const bookings = await Booking.find({
    eventStatus: { $ne: "cancelado" },
    $or: [
      { eventDate: { $gte: from, $lt: to } },
      { eventStatus: { $in: ["en_camino", "montando"] } },
    ],
  })
    .sort({ eventDate: 1 })
    .limit(200)
    .lean<IBooking[]>();

  const secrets = await Secret.find(
    {
      bookingId: { $in: bookings.map((b) => b._id) },
      status: { $ne: "reemplazado" },
    },
    { bookingId: 1, status: 1 }
  ).lean();

  const medicalByBooking = new Map<string, MedicalStatus>();
  for (const secret of secrets) {
    const key = String(secret.bookingId);
    const current = medicalByBooking.get(key);
    // Prioridad: revelado > registrado > pendiente
    const rank = { pendiente: 1, registrado: 2, revelado: 3 } as const;
    const status = secret.status as "pendiente" | "registrado" | "revelado";
    if (!current || current === "sin_enlace" || rank[status] > rank[current]) {
      medicalByBooking.set(key, status);
    }
  }

  const operations: LiveOperation[] = [];

  for (const b of bookings) {
    const eventDate = new Date(b.eventDate);
    const dayKey = eventDayKey(eventDate);
    const active = b.eventStatus === "en_camino" || b.eventStatus === "montando";
    if (!active && dayKey !== todayKey && dayKey !== tomorrowKey) continue;

    const client = (b.clientInfo || {}) as Record<string, unknown>;
    const total = Number(b.totalAmount) || 0;
    const paid =
      Number(b.amountPaid) > 0
        ? Number(b.amountPaid)
        : PAID_STATUSES.has(String(b.paymentStatus))
          ? Number(b.advanceAmount) || 0
          : 0;
    const { dateLabel, timeLabel } = formatBookingDate(eventDate, b.eventTime);

    operations.push({
      id: String(b._id),
      packageName: b.packageName || "Montaje de revelación",
      clientName: readString(client, ["name", "nombre"]) || "Cliente",
      clientPhone: readString(client, ["phone", "telefono", "whatsapp"]),
      address:
        (typeof b.address === "string" && b.address.trim()) ||
        readString(client, ["address", "direccion", "eventAddress"]),
      dayKey,
      dateLabel,
      timeLabel,
      eventStatus: (b.eventStatus as EventStatus) || "agendado",
      crew: typeof b.crew === "string" && b.crew.trim() ? b.crew.trim() : null,
      isPaid: paid > 0,
      balance: Math.max(total - paid, 0),
      medicalStatus: medicalByBooking.get(String(b._id)) || "sin_enlace",
      updatedAt: b.updatedAt ? new Date(b.updatedAt).toISOString() : null,
    });
  }

  operations.sort((a, b) =>
    a.dayKey !== b.dayKey
      ? a.dayKey.localeCompare(b.dayKey)
      : (a.timeLabel || "99:99").localeCompare(b.timeLabel || "99:99")
  );

  return {
    generatedAt: now.toISOString(),
    todayKey,
    tomorrowKey,
    operations,
  };
}
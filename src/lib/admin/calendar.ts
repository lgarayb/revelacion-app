import dbConnect from "@/lib/mongodb";
import Booking, { type EventStatus, type IBooking } from "@/models/Booking";
import Secret from "@/models/Secret";
import { formatBookingDate, isDateOnly } from "@/lib/booking-dates";

/**
 * Datos del calendario del admin (fuente única: MongoDB).
 * Los días se calculan en hora de CDMX.
 */
const TIME_ZONE = "America/Mexico_City";
const PAID_STATUSES = new Set(["anticipo_pagado", "pagado"]);

export type CalendarMedicalStatus = "sin_enlace" | "pendiente" | "registrado";

export interface CalendarEvent {
  id: string;
  dayKey: string;
  dateLabel: string;
  timeLabel: string | null;
  packageName: string;
  clientName: string;
  clientPhone: string | null;
  address: string | null;
  eventStatus: EventStatus;
  crew: string | null;
  isPaid: boolean;
  totalAmount: number;
  balance: number;
  medicalStatus: CalendarMedicalStatus;
}

export interface CalendarMonthData {
  monthKey: string; // YYYY-MM
  todayKey: string; // YYYY-MM-DD
  events: CalendarEvent[];
}

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayKeyCdmx(): string {
  return keyFormatter.format(new Date());
}

export function isValidMonthKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function eventDayKey(date: Date): string {
  return isDateOnly(date) ? date.toISOString().slice(0, 10) : keyFormatter.format(date);
}

function readString(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export async function getCalendarMonth(monthKey: string): Promise<CalendarMonthData> {
  await dbConnect();

  const [year, month] = monthKey.split("-").map(Number);
  // Ventana con margen de un día por zona horaria
  const from = new Date(Date.UTC(year, month - 1, 0));
  const to = new Date(Date.UTC(year, month, 2));

  const bookings = await Booking.find({ eventDate: { $gte: from, $lt: to } })
    .sort({ eventDate: 1 })
    .limit(1000)
    .lean<IBooking[]>();

  const secrets = await Secret.find(
    {
      bookingId: { $in: bookings.map((b) => b._id) },
      status: { $ne: "reemplazado" },
    },
    { bookingId: 1, status: 1 }
  ).lean();

  const medical = new Map<string, CalendarMedicalStatus>();
  for (const secret of secrets) {
    const key = String(secret.bookingId);
    const status: CalendarMedicalStatus =
      secret.status === "pendiente" ? "pendiente" : "registrado";
    if (medical.get(key) !== "registrado") medical.set(key, status);
  }

  const events: CalendarEvent[] = [];

  for (const b of bookings) {
    const eventDate = new Date(b.eventDate);
    const dayKey = eventDayKey(eventDate);
    if (dayKey.slice(0, 7) !== monthKey) continue;

    const client = (b.clientInfo || {}) as Record<string, unknown>;
    const total = Number(b.totalAmount) || 0;
    const paid =
      Number(b.amountPaid) > 0
        ? Number(b.amountPaid)
        : PAID_STATUSES.has(String(b.paymentStatus))
          ? Number(b.advanceAmount) || 0
          : 0;
    const { dateLabel, timeLabel } = formatBookingDate(eventDate, b.eventTime);

    events.push({
      id: String(b._id),
      dayKey,
      dateLabel,
      timeLabel,
      packageName: b.packageName || "Montaje de revelación",
      clientName: readString(client, ["name", "nombre"]) || "Cliente",
      clientPhone: readString(client, ["phone", "telefono", "whatsapp"]),
      address:
        (typeof b.address === "string" && b.address.trim()) ||
        readString(client, ["address", "direccion", "eventAddress"]),
      eventStatus: (b.eventStatus as EventStatus) || "agendado",
      crew: typeof b.crew === "string" && b.crew.trim() ? b.crew.trim() : null,
      isPaid: paid > 0,
      totalAmount: total,
      balance: Math.max(total - paid, 0),
      medicalStatus: medical.get(String(b._id)) || "sin_enlace",
    });
  }

  events.sort((a, b) =>
    a.dayKey !== b.dayKey
      ? a.dayKey.localeCompare(b.dayKey)
      : (a.timeLabel || "99:99").localeCompare(b.timeLabel || "99:99")
  );

  return { monthKey, todayKey: todayKeyCdmx(), events };
}
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Booking, { type EventStatus, type IBooking } from "@/models/Booking";
import Package from "@/models/Package";

/**
 * Datos del Dashboard calculados en el servidor con la zona horaria de CDMX.
 * México no usa horario de verano desde 2022: CDMX es UTC-6 todo el año.
 */
const TIME_ZONE = "America/Mexico_City";
const CDMX_OFFSET_MS = 6 * 60 * 60 * 1000;
const UPCOMING_DAYS = 7;
const PENDING_PAYMENT_ALERT_MS = 24 * 60 * 60 * 1000;

const PAID_STATUSES = new Set([
  "anticipo_pagado",
  "pagado",
  "paid",
  "succeeded",
  "approved",
  "completado",
]);

const CANCELLED_STATUSES = new Set([
  "cancelado",
  "cancelled",
  "canceled",
  "reembolsado",
  "refunded",
]);

export interface DashboardEvent {
  id: string;
  packageName: string;
  clientName: string;
  clientPhone: string | null;
  address: string | null;
  dateKey: string;
  dateLabel: string;
  timeLabel: string | null;
  eventStatus: EventStatus;
  isPaid: boolean;
  crew: string | null;
  totalAmount: number;
  amountPaid: number;
  balance: number;
}

export interface DashboardAlert {
  id: string;
  type: "pago_pendiente" | "sin_cuadrilla";
  title: string;
  detail: string;
}

export interface DashboardData {
  generatedAt: string;
  todayKey: string;
  todayLabel: string;
  kpis: {
    depositsToday: number;
    depositsTodayCount: number;
    monthRevenue: number;
    prevMonthRevenue: number;
    upcomingCount: number;
    pendingBalance: number;
    avgTicket: number | null;
  };
  today: DashboardEvent[];
  upcoming: DashboardEvent[];
  alerts: DashboardAlert[];
  catalog: {
    active: number;
    inactive: number;
    topPackageName: string | null;
    topPackageCount: number;
  };
}

// ---------- Fechas ----------

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dayLabelFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

const longDayFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** YYYY-MM-DD de un instante, en hora de CDMX */
function cdmxKey(date: Date): string {
  return keyFormatter.format(date);
}

/** Una fecha guardada a medianoche UTC exacta se trata como "solo día" */
function isDateOnly(date: Date): boolean {
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  );
}

function eventDateKey(date: Date): string {
  return isDateOnly(date) ? date.toISOString().slice(0, 10) : cdmxKey(date);
}

function addDaysToKey(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function prevMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 2, 1));
  return d.toISOString().slice(0, 7);
}

/** Inicio del día de CDMX (YYYY-MM-DD) expresado en UTC */
function cdmxDayStartUtc(key: string): Date {
  return new Date(Date.parse(`${key}T00:00:00Z`) + CDMX_OFFSET_MS);
}

function labelForKey(key: string): string {
  return dayLabelFormatter.format(new Date(`${key}T12:00:00Z`));
}

// ---------- Reservas ----------

type LeanBooking = IBooking;

function readString(
  source: Record<string, unknown> | undefined,
  keys: string[]
): string | null {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function isCancelled(b: LeanBooking): boolean {
  return (
    b.eventStatus === "cancelado" ||
    CANCELLED_STATUSES.has(String(b.paymentStatus || "").toLowerCase())
  );
}

function isPaid(b: LeanBooking): boolean {
  return (
    Number(b.amountPaid) > 0 ||
    PAID_STATUSES.has(String(b.paymentStatus || "").toLowerCase())
  );
}

function paidAmount(b: LeanBooking): number {
  const explicit = Number(b.amountPaid) || 0;
  if (explicit > 0) return explicit;
  return isPaid(b) ? Number(b.advanceAmount) || 0 : 0;
}

/** Fecha de pago; en reservas antiguas sin paidAt se aproxima con su creación */
function paidAtDate(b: LeanBooking): Date {
  if (b.paidAt) return new Date(b.paidAt);
  if (b.updatedAt) return new Date(b.updatedAt);
  return b._id.getTimestamp();
}

function createdAtDate(b: LeanBooking): Date {
  return b.createdAt ? new Date(b.createdAt) : b._id.getTimestamp();
}

function toDashboardEvent(
  b: LeanBooking,
  packageNames: Map<string, string>
): DashboardEvent {
  const eventDate = new Date(b.eventDate);
  const key = eventDateKey(eventDate);
  const client = (b.clientInfo || {}) as Record<string, unknown>;

  const timeLabel =
    typeof b.eventTime === "string" && b.eventTime
      ? b.eventTime
      : isDateOnly(eventDate)
        ? null
        : timeFormatter.format(eventDate);

  const total = Number(b.totalAmount) || 0;
  const paid = paidAmount(b);

  return {
    id: String(b._id),
    packageName:
      b.packageName ||
      packageNames.get(String(b.packageId)) ||
      "Montaje de revelación",
    clientName:
      readString(client, ["name", "nombre", "fullName", "nombreCompleto"]) ||
      "Cliente sin nombre",
    clientPhone: readString(client, ["phone", "telefono", "whatsapp", "celular"]),
    address:
      (typeof b.address === "string" && b.address.trim()) ||
      readString(client, ["address", "direccion", "ubicacion", "location"]),
    dateKey: key,
    dateLabel: labelForKey(key),
    timeLabel,
    eventStatus: (b.eventStatus as EventStatus) || "agendado",
    isPaid: isPaid(b),
    crew: typeof b.crew === "string" && b.crew.trim() ? b.crew.trim() : null,
    totalAmount: total,
    amountPaid: paid,
    balance: Math.max(total - paid, 0),
  };
}

function sortEvents(a: DashboardEvent, b: DashboardEvent): number {
  if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
  return (a.timeLabel || "99:99").localeCompare(b.timeLabel || "99:99");
}

export async function getDashboardData(): Promise<DashboardData> {
  await dbConnect();

  const now = new Date();
  const todayKey = cdmxKey(now);
  const monthKey = todayKey.slice(0, 7);
  const lastMonthKey = prevMonthKey(monthKey);
  const lastUpcomingKey = addDaysToKey(todayKey, UPCOMING_DAYS);

  // Desde el día 1 del mes anterior (CDMX), para ingresos y comparativo
  const prevMonthStart = cdmxDayStartUtc(`${lastMonthKey}-01`);
  const prevMonthStartId = mongoose.Types.ObjectId.createFromTime(
    Math.floor(prevMonthStart.getTime() / 1000)
  );

  // Desde la medianoche UTC de hoy: incluye fechas "solo día" de hoy
  const eventsFrom = new Date(`${todayKey}T00:00:00Z`);

  const [bookings, packages] = await Promise.all([
    Booking.find({
      $or: [
        { eventDate: { $gte: eventsFrom } },
        { paidAt: { $gte: prevMonthStart } },
        { _id: { $gte: prevMonthStartId } },
      ],
    })
      .sort({ eventDate: 1 })
      .limit(3000)
      .lean<LeanBooking[]>(),
    Package.find({}, { name: 1, isActive: 1 }).lean(),
  ]);

  const packageNames = new Map<string, string>();
  let activePackages = 0;
  let inactivePackages = 0;
  for (const pkg of packages) {
    packageNames.set(String(pkg._id), pkg.name);
    if (pkg.isActive) activePackages += 1;
    else inactivePackages += 1;
  }

  let depositsToday = 0;
  let depositsTodayCount = 0;
  let monthRevenue = 0;
  let prevMonthRevenue = 0;
  let pendingBalance = 0;
  let monthTicketSum = 0;
  let monthTicketCount = 0;
  const monthSalesByPackage = new Map<string, number>();

  const today: DashboardEvent[] = [];
  const upcoming: DashboardEvent[] = [];
  const alerts: DashboardAlert[] = [];

  for (const b of bookings) {
    if (!b.eventDate) continue;

    const cancelled = isCancelled(b);
    const paid = isPaid(b);
    const event = toDashboardEvent(b, packageNames);

    // Ingresos (por fecha de pago)
    if (paid && !cancelled) {
      const amount = paidAmount(b);
      const paidKey = cdmxKey(paidAtDate(b));

      if (paidKey === todayKey) {
        depositsToday += amount;
        depositsTodayCount += 1;
      }
      if (paidKey.slice(0, 7) === monthKey) {
        monthRevenue += amount;
        monthTicketSum += Number(b.totalAmount) || 0;
        monthTicketCount += 1;
        const pkgKey = String(b.packageId);
        monthSalesByPackage.set(pkgKey, (monthSalesByPackage.get(pkgKey) || 0) + 1);
      } else if (paidKey.slice(0, 7) === lastMonthKey) {
        prevMonthRevenue += amount;
      }
    }

    if (cancelled || event.dateKey < todayKey) continue;

    // Saldo por cobrar de eventos futuros
    pendingBalance += event.balance;

    // Agenda
    if (event.dateKey === todayKey) today.push(event);
    else if (event.dateKey <= lastUpcomingKey) upcoming.push(event);

    // Alertas
    const ageMs = now.getTime() - createdAtDate(b).getTime();
    if (!paid && ageMs > PENDING_PAYMENT_ALERT_MS) {
      alerts.push({
        id: `${event.id}-pago`,
        type: "pago_pendiente",
        title: `Anticipo sin pagar · ${event.clientName}`,
        detail: `${event.packageName} · ${event.dateLabel}`,
      });
    }

    if (paid && !event.crew && event.dateKey <= lastUpcomingKey) {
      alerts.push({
        id: `${event.id}-cuadrilla`,
        type: "sin_cuadrilla",
        title: `Sin cuadrilla asignada · ${event.clientName}`,
        detail: `${event.packageName} · ${event.dateLabel}${
          event.timeLabel ? ` · ${event.timeLabel}` : ""
        }`,
      });
    }
  }

  today.sort(sortEvents);
  upcoming.sort(sortEvents);

  let topPackageName: string | null = null;
  let topPackageCount = 0;
  for (const [pkgId, count] of monthSalesByPackage) {
    if (count > topPackageCount) {
      topPackageCount = count;
      topPackageName = packageNames.get(pkgId) || null;
    }
  }

  return {
    generatedAt: now.toISOString(),
    todayKey,
    todayLabel: longDayFormatter.format(new Date(`${todayKey}T12:00:00Z`)),
    kpis: {
      depositsToday,
      depositsTodayCount,
      monthRevenue,
      prevMonthRevenue,
      upcomingCount: today.length + upcoming.length,
      pendingBalance,
      avgTicket:
        monthTicketCount > 0 ? Math.round(monthTicketSum / monthTicketCount) : null,
    },
    today,
    upcoming,
    alerts: alerts.slice(0, 12),
    catalog: {
      active: activePackages,
      inactive: inactivePackages,
      topPackageName,
      topPackageCount,
    },
  };
}
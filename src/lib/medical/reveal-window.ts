import { getEventStart } from "@/lib/booking-dates";

/**
 * Ventana en la que la cuadrilla puede ver el resultado:
 * desde 4 horas antes del inicio del evento hasta 24 horas después.
 * Si la reserva no tiene hora, se toma 09:00 de ese día (ventana desde las 05:00).
 */
const OPENS_BEFORE_MS = 4 * 60 * 60 * 1000;
const CLOSES_AFTER_MS = 24 * 60 * 60 * 1000;

export function getRevealWindow(
  eventDate: Date | string,
  eventTime?: string | null
): { opensAt: Date; closesAt: Date } {
  const { start } = getEventStart(eventDate, eventTime);
  return {
    opensAt: new Date(start.getTime() - OPENS_BEFORE_MS),
    closesAt: new Date(start.getTime() + CLOSES_AFTER_MS),
  };
}

export function isRevealWindowOpen(
  eventDate: Date | string,
  eventTime?: string | null,
  now: Date = new Date()
): boolean {
  const { opensAt, closesAt } = getRevealWindow(eventDate, eventTime);
  return now >= opensAt && now <= closesAt;
}
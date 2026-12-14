/**
 * Fechas de reservas en hora de CDMX.
 * Una fecha guardada a medianoche UTC exacta se interpreta como "solo día"
 * (así llegan los <input type="date">), sin hora definida.
 */
const TIME_ZONE = "America/Mexico_City";
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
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

export function isDateOnly(date: Date): boolean {
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  );
}

function dayKey(date: Date): string {
  return isDateOnly(date)
    ? date.toISOString().slice(0, 10)
    : dayKeyFormatter.format(date);
}

export function formatBookingDate(
  eventDate: Date | string,
  eventTime?: string | null
): { dateLabel: string; timeLabel: string | null } {
  const date = new Date(eventDate);
  const dateOnly = isDateOnly(date);

  const dateLabel = new Intl.DateTimeFormat("es-MX", {
    timeZone: dateOnly ? "UTC" : TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  const timeLabel =
    eventTime && TIME_REGEX.test(eventTime)
      ? eventTime
      : dateOnly
        ? null
        : timeFormatter.format(date);

  return { dateLabel, timeLabel };
}

/**
 * Inicio real del evento. Si no hay hora, se usa 09:00 como marcador.
 */
export function getEventStart(
  eventDate: Date | string,
  eventTime?: string | null
): { start: Date; hasTime: boolean } {
  const date = new Date(eventDate);
  const key = dayKey(date);

  if (eventTime && TIME_REGEX.test(eventTime)) {
    return { start: new Date(`${key}T${eventTime}:00-06:00`), hasTime: true };
  }
  if (!isDateOnly(date)) {
    return { start: date, hasTime: true };
  }
  return { start: new Date(`${key}T09:00:00-06:00`), hasTime: false };
}
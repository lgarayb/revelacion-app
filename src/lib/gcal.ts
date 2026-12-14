import { google, type calendar_v3 } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/calendar"];

interface EventData {
  title: string;
  location: string;
  startTime: Date;
  endTime: Date;
  description: string;
}

let calendarClient: calendar_v3.Calendar | null = null;

// Inicialización perezosa: el build no truena si faltan variables
function getCalendar(): calendar_v3.Calendar {
  if (calendarClient) return calendarClient;

  const email = process.env.GOOGLE_CLIENT_EMAIL;
  // Vercel guarda los saltos de línea de la llave como "\n" literal
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!email || !key) {
    throw new Error("Faltan GOOGLE_CLIENT_EMAIL o GOOGLE_PRIVATE_KEY");
  }

  // googleapis 178+: el constructor recibe un solo objeto de opciones
  const auth = new google.auth.JWT({
    email,
    key,
    scopes: SCOPES,
  });

  calendarClient = google.calendar({ version: "v3", auth });
  return calendarClient;
}

export async function createCalendarEvent(eventData: EventData) {
  try {
    const calendar = getCalendar();

    const response = await calendar.events.insert({
      calendarId: process.env.GOOGLE_CALENDAR_ID || "primary",
      requestBody: {
        summary: eventData.title,
        location: eventData.location,
        description: eventData.description,
        start: {
          dateTime: eventData.startTime.toISOString(),
          timeZone: "America/Mexico_City",
        },
        end: {
          dateTime: eventData.endTime.toISOString(),
          timeZone: "America/Mexico_City",
        },
        colorId: "5", // Color distintivo en el calendario
      },
    });

    return { success: true, eventLink: response.data.htmlLink };
  } catch (error) {
    console.error("Error insertando en Google Calendar:", error);
    return { success: false, error };
  }
}
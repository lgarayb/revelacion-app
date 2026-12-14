import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Secret from "@/models/Secret";
import { encryptValue, hashToken } from "@/lib/medical/crypto";
import { TOKEN_REGEX, isMedicalResult } from "@/lib/medical/results";

// Nunca se escribe el resultado en logs ni en respuestas.
const NO_STORE = { "Cache-Control": "no-store" };

function reply(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply({ error: "Solicitud inválida" }, 400);
  }

  const data = (body ?? {}) as Record<string, unknown>;
  const token = typeof data.token === "string" ? data.token : "";
  const result = data.result;
  const resultConfirm = data.resultConfirm;
  const confirmed = data.confirmed === true;
  const professionalName =
    typeof data.professionalName === "string"
      ? data.professionalName.trim().slice(0, 120) || undefined
      : undefined;

  if (!TOKEN_REGEX.test(token)) {
    return reply({ error: "El enlace no es válido." }, 400);
  }
  if (!isMedicalResult(result) || result !== resultConfirm) {
    return reply(
      { error: "Selecciona el resultado y confírmalo con la misma opción." },
      400
    );
  }
  if (!confirmed) {
    return reply({ error: "Debes confirmar que el resultado es correcto." }, 400);
  }

  try {
    await dbConnect();
    const secret = await Secret.findOne({ tokenHash: hashToken(token) }).lean();

    if (!secret) {
      return reply({ error: "El enlace no es válido." }, 404);
    }
    if (secret.status !== "pendiente") {
      return reply(
        { error: "Este enlace ya fue utilizado. El resultado no se puede modificar." },
        409
      );
    }
    if (new Date(secret.expiresAt).getTime() < Date.now()) {
      return reply({ error: "Este enlace venció. Contacta a Revelación." }, 410);
    }

    const encryptedResult = encryptValue(result, String(secret.bookingId));

    // Atómico: solo se registra si sigue pendiente
    const updated = await Secret.findOneAndUpdate(
      { _id: secret._id, status: "pendiente" },
      {
        $set: {
          status: "registrado",
          encryptedResult,
          professionalName,
          submittedAt: new Date(),
        },
      },
      { new: true, projection: { _id: 1 } }
    ).lean();

    if (!updated) {
      return reply(
        { error: "Este enlace ya fue utilizado. El resultado no se puede modificar." },
        409
      );
    }

    return reply({ ok: true }, 200);
  } catch (error) {
    console.error(
      "[secreto/resolve] Error al registrar:",
      error instanceof Error ? error.message : "desconocido"
    );
    return reply({ error: "No se pudo registrar. Intenta de nuevo." }, 500);
  }
}
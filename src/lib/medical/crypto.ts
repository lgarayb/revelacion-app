import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "crypto";
import type { IEncryptedPayload } from "@/models/Secret";

/**
 * Cifrado del resultado médico con AES-256-GCM.
 * La llave vive solo en la variable MEDICAL_ENCRYPTION_KEY (32 bytes en base64).
 * ⚠️ Si se pierde o se cambia la llave, los resultados ya guardados no se pueden leer.
 */
const ALGORITHM = "aes-256-gcm";
const KEY_VERSION = 1;

function getKey(): Buffer {
  const raw = process.env.MEDICAL_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error("MEDICAL_ENCRYPTION_KEY no está configurada");
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("MEDICAL_ENCRYPTION_KEY debe ser de 32 bytes en base64");
  }
  return key;
}

/** Token aleatorio de 256 bits para la URL del médico */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Solo el hash del token se guarda en la base de datos */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Cifra un valor. `context` (el id de la reserva) se usa como dato
 * autenticado: el cifrado no sirve si se copia a otra reserva.
 */
export function encryptValue(plain: string, context: string): IEncryptedPayload {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);

  return {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
    keyVersion: KEY_VERSION,
  };
}

export function decryptValue(payload: IEncryptedPayload, context: string): string {
  const decipher = createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(payload.iv, "base64")
  );
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.data, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
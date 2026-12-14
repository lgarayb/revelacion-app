import mongoose, { Schema, type Model, type Types } from "mongoose";

/**
 * Enlace médico confidencial.
 * - El token NUNCA se guarda: solo su hash SHA-256.
 * - El resultado se guarda cifrado con AES-256-GCM (src/lib/medical/crypto.ts).
 *
 * Estados:
 *  pendiente   → enlace activo, esperando al médico
 *  registrado  → el médico ya registró el resultado (cifrado)
 *  revelado    → la cuadrilla ya lo consultó el día del evento
 *  reemplazado → enlace invalidado porque se generó uno nuevo
 */
export const SECRET_STATUSES = [
  "pendiente",
  "registrado",
  "revelado",
  "reemplazado",
] as const;

export type SecretStatus = (typeof SECRET_STATUSES)[number];

export interface IEncryptedPayload {
  iv: string;
  tag: string;
  data: string;
  keyVersion: number;
}

export interface ISecret {
  _id: Types.ObjectId;
  bookingId: Types.ObjectId;
  tokenHash: string;
  status: SecretStatus;
  expiresAt: Date;
  encryptedResult?: IEncryptedPayload;
  professionalName?: string;
  submittedAt?: Date;
  revealedAt?: Date;
  revealedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const EncryptedPayloadSchema = new Schema<IEncryptedPayload>(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    data: { type: String, required: true },
    keyVersion: { type: Number, required: true, default: 1 },
  },
  { _id: false }
);

const SecretSchema = new Schema<ISecret>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: SECRET_STATUSES,
      default: "pendiente",
      index: true,
    },
    expiresAt: { type: Date, required: true },
    encryptedResult: { type: EncryptedPayloadSchema },
    professionalName: { type: String, trim: true, maxlength: 120 },
    submittedAt: { type: Date },
    revealedAt: { type: Date },
    revealedBy: { type: String, trim: true, maxlength: 160 },
  },
  { timestamps: true }
);

const Secret: Model<ISecret> =
  (mongoose.models.Secret as Model<ISecret>) ||
  mongoose.model<ISecret>("Secret", SecretSchema);

export default Secret;
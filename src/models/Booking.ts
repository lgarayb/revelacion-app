import mongoose, { Schema, type Model, type Types } from "mongoose";

/**
 * Estados operativos del montaje (los usa el Dashboard y la cuadrilla).
 */
export const EVENT_STATUSES = [
  "agendado",
  "confirmado",
  "en_camino",
  "montando",
  "completado",
  "cancelado",
] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];

/**
 * Estados de pago usados por la app. No se aplica enum en el esquema
 * para no romper documentos ni webhooks que ya guardan otros valores.
 */
export const PAYMENT_STATUSES = [
  "pendiente",
  "anticipo_pagado",
  "pagado",
  "cancelado",
  "reembolsado",
] as const;

export interface IClientInfo {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  [key: string]: unknown;
}

export interface IBooking {
  _id: Types.ObjectId;
  packageId: string;
  packageName?: string;
  clientInfo?: IClientInfo;
  eventDate: Date;
  eventTime?: string; // "HH:mm" en hora de CDMX
  address?: string;
  totalAmount: number;
  advanceAmount: number;
  amountPaid: number;
  paymentStatus: string;
  paymentProvider?: string;
  paymentIntentId?: string;
  paidAt?: Date;
  eventStatus: EventStatus;
  crew?: string;
  internalNotes?: string;
  createdAt?: Date;
  updatedAt?: Date;
  // Compatibilidad con código existente que lee/escribe campos adicionales
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

const BookingSchema = new Schema<IBooking>(
  {
    packageId: { type: String, required: true, index: true },
    packageName: { type: String, trim: true },
    clientInfo: { type: Schema.Types.Mixed, default: {} },
    eventDate: { type: Date, required: true, index: true },
    eventTime: {
      type: String,
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida (usa HH:mm)"],
    },
    address: { type: String, trim: true, maxlength: 400 },
    totalAmount: { type: Number, required: true, min: 0 },
    advanceAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    paymentStatus: { type: String, default: "pendiente", index: true },
    paymentProvider: { type: String, trim: true },
    paymentIntentId: { type: String, trim: true, index: true, sparse: true },
    paidAt: { type: Date },
    eventStatus: {
      type: String,
      enum: EVENT_STATUSES,
      default: "agendado",
      index: true,
    },
    crew: { type: String, trim: true, maxlength: 120 },
    internalNotes: { type: String, trim: true, maxlength: 2000 },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

const Booking: Model<IBooking> =
  (mongoose.models.Booking as Model<IBooking>) ||
  mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
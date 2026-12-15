import mongoose, { Schema, type Model, type Types } from "mongoose";

/**
 * Historial de movimientos de inventario: quién movió qué, cuánto y por qué.
 */
export const MOVEMENT_TYPES = ["alta", "entrada", "salida", "ajuste"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export interface IInventoryMovement {
  _id: Types.ObjectId;
  assetId: Types.ObjectId;
  assetName: string;
  type: MovementType;
  delta: number;
  quantityAfter: number;
  note?: string;
  userEmail?: string;
  createdAt?: Date;
}

const InventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    assetId: { type: Schema.Types.ObjectId, ref: "Asset", required: true, index: true },
    assetName: { type: String, required: true, trim: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    delta: { type: Number, required: true },
    quantityAfter: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 200 },
    userEmail: { type: String, trim: true, maxlength: 160 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

InventoryMovementSchema.index({ createdAt: -1 });

const InventoryMovement: Model<IInventoryMovement> =
  (mongoose.models.InventoryMovement as Model<IInventoryMovement>) ||
  mongoose.model<IInventoryMovement>("InventoryMovement", InventoryMovementSchema);

export default InventoryMovement;
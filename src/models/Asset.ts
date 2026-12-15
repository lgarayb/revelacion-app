import mongoose, { Schema, type Model, type Types } from "mongoose";

/**
 * Insumo o equipo del inventario (extintores, cartuchos, EPP, etc.).
 * La existencia solo se modifica con movimientos (ver InventoryMovement).
 */
export interface IAsset {
  _id: Types.ObjectId;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  minStock: number;
  notes?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const AssetSchema = new Schema<IAsset>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
      unique: true,
    },
    category: { type: String, trim: true, maxlength: 60, default: "General" },
    unit: { type: String, trim: true, maxlength: 20, default: "pzas" },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    minStock: { type: Number, required: true, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

const Asset: Model<IAsset> =
  (mongoose.models.Asset as Model<IAsset>) ||
  mongoose.model<IAsset>("Asset", AssetSchema);

export default Asset;
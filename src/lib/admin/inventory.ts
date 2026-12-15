import dbConnect from "@/lib/mongodb";
import Asset, { type IAsset } from "@/models/Asset";
import InventoryMovement, {
  type IInventoryMovement,
  type MovementType,
} from "@/models/InventoryMovement";

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  minStock: number;
  isLow: boolean;
  updatedAt: string | null;
}

export interface InventoryMovementItem {
  id: string;
  assetName: string;
  type: MovementType;
  delta: number;
  quantityAfter: number;
  note: string | null;
  userEmail: string | null;
  createdAt: string | null;
}

export interface InventoryData {
  items: InventoryItem[];
  movements: InventoryMovementItem[];
  categories: string[];
}

export async function getInventory(): Promise<InventoryData> {
  await dbConnect();

  const [assets, movements] = await Promise.all([
    Asset.find({ isActive: true }).sort({ category: 1, name: 1 }).lean<IAsset[]>(),
    InventoryMovement.find({})
      .sort({ createdAt: -1 })
      .limit(25)
      .lean<IInventoryMovement[]>(),
  ]);

  const items: InventoryItem[] = assets.map((a) => ({
    id: String(a._id),
    name: a.name,
    sku: a.sku,
    category: a.category || "General",
    unit: a.unit || "pzas",
    quantity: Number(a.quantity) || 0,
    minStock: Number(a.minStock) || 0,
    isLow: (Number(a.quantity) || 0) <= (Number(a.minStock) || 0),
    updatedAt: a.updatedAt ? new Date(a.updatedAt).toISOString() : null,
  }));

  const categories = Array.from(new Set(items.map((i) => i.category))).sort();

  return {
    items,
    categories,
    movements: movements.map((m) => ({
      id: String(m._id),
      assetName: m.assetName,
      type: m.type,
      delta: m.delta,
      quantityAfter: m.quantityAfter,
      note: m.note || null,
      userEmail: m.userEmail || null,
      createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
    })),
  };
}
"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { authOptions, isAdminSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Asset from "@/models/Asset";
import InventoryMovement from "@/models/InventoryMovement";

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface NewAssetInput {
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  minStock: number;
}

const MAX_QTY = 100_000;

async function getAdminEmail(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) return null;
  return session?.user?.email || "admin";
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= MAX_QTY ? n : null;
}

export async function createAsset(input: NewAssetInput): Promise<ActionResult> {
  const userEmail = await getAdminEmail();
  if (!userEmail) return { ok: false, error: "No autorizado" };

  const name = cleanText(input.name, 120);
  const sku = cleanText(input.sku, 40).toUpperCase().replace(/\s+/g, "-");
  const category = cleanText(input.category, 60) || "General";
  const unit = cleanText(input.unit, 20) || "pzas";
  const quantity = cleanInt(input.quantity);
  const minStock = cleanInt(input.minStock);

  if (name.length < 3) return { ok: false, error: "Escribe el nombre del insumo" };
  if (!/^[A-Z0-9-]{3,40}$/.test(sku)) {
    return { ok: false, error: "SKU inválido: usa letras, números y guiones (mín. 3)" };
  }
  if (quantity === null || minStock === null) {
    return { ok: false, error: "Existencia y mínimo deben ser números enteros ≥ 0" };
  }

  try {
    await dbConnect();
    const asset = await Asset.create({ name, sku, category, unit, quantity, minStock });

    await InventoryMovement.create({
      assetId: asset._id,
      assetName: asset.name,
      type: "alta",
      delta: quantity,
      quantityAfter: quantity,
      note: "Alta en inventario",
      userEmail,
    });

    revalidatePath("/admin/inventario");
    return { ok: true };
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return { ok: false, error: "Ya existe un insumo con ese SKU" };
    }
    console.error("createAsset error:", error);
    return { ok: false, error: "No se pudo agregar el insumo" };
  }
}

/**
 * Entrada (+) o salida (−) de inventario. Atómico: nunca deja existencias negativas.
 */
export async function adjustStock(
  assetId: string,
  delta: number,
  note: string
): Promise<ActionResult> {
  const userEmail = await getAdminEmail();
  if (!userEmail) return { ok: false, error: "No autorizado" };

  if (!mongoose.isValidObjectId(assetId)) return { ok: false, error: "Insumo inválido" };
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MAX_QTY) {
    return { ok: false, error: "Cantidad inválida" };
  }

  try {
    await dbConnect();

    const updated = await Asset.findOneAndUpdate(
      {
        _id: assetId,
        isActive: true,
        ...(delta < 0 ? { quantity: { $gte: -delta } } : {}),
      },
      { $inc: { quantity: delta } },
      { new: true }
    ).lean();

    if (!updated) {
      return {
        ok: false,
        error: delta < 0 ? "No hay suficiente existencia para esa salida" : "El insumo no existe",
      };
    }

    await InventoryMovement.create({
      assetId: updated._id,
      assetName: updated.name,
      type: delta > 0 ? "entrada" : "salida",
      delta,
      quantityAfter: updated.quantity,
      note: cleanText(note, 200) || undefined,
      userEmail,
    });

    revalidatePath("/admin/inventario");
    return { ok: true };
  } catch (error) {
    console.error("adjustStock error:", error);
    return { ok: false, error: "No se pudo actualizar la existencia" };
  }
}

export async function updateMinStock(assetId: string, minStock: number): Promise<ActionResult> {
  const userEmail = await getAdminEmail();
  if (!userEmail) return { ok: false, error: "No autorizado" };

  const value = cleanInt(minStock);
  if (!mongoose.isValidObjectId(assetId) || value === null) {
    return { ok: false, error: "Valor inválido" };
  }

  try {
    await dbConnect();
    const result = await Asset.updateOne({ _id: assetId }, { $set: { minStock: value } });
    if (result.matchedCount === 0) return { ok: false, error: "El insumo no existe" };
    revalidatePath("/admin/inventario");
    return { ok: true };
  } catch (error) {
    console.error("updateMinStock error:", error);
    return { ok: false, error: "No se pudo actualizar el mínimo" };
  }
}

/** Archiva el insumo (no se borra, para conservar el historial). */
export async function archiveAsset(assetId: string): Promise<ActionResult> {
  const userEmail = await getAdminEmail();
  if (!userEmail) return { ok: false, error: "No autorizado" };
  if (!mongoose.isValidObjectId(assetId)) return { ok: false, error: "Insumo inválido" };

  try {
    await dbConnect();
    const asset = await Asset.findOneAndUpdate(
      { _id: assetId, isActive: true },
      { $set: { isActive: false } },
      { new: true }
    ).lean();
    if (!asset) return { ok: false, error: "El insumo no existe" };

    await InventoryMovement.create({
      assetId: asset._id,
      assetName: asset.name,
      type: "ajuste",
      delta: 0,
      quantityAfter: asset.quantity,
      note: "Insumo archivado",
      userEmail,
    });

    revalidatePath("/admin/inventario");
    return { ok: true };
  } catch (error) {
    console.error("archiveAsset error:", error);
    return { ok: false, error: "No se pudo archivar" };
  }
}
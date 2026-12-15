"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  AlertTriangle,
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  History,
  Loader2,
  PackagePlus,
  Search,
  X,
} from "lucide-react";
import type { InventoryData, InventoryItem } from "@/lib/admin/inventory";
import {
  adjustStock,
  archiveAsset,
  createAsset,
  updateMinStock,
} from "@/app/(admin)/admin/inventario/actions";

const CATEGORY_SUGGESTIONS = [
  "Pirotecnia fría",
  "Humo y extintores",
  "Polvo holi",
  "Confeti y efectos",
  "Equipo y máquinas",
  "Seguridad (EPP)",
  "Operación en campo",
];

const UNIT_SUGGESTIONS = ["pzas", "cargas", "kits", "kg", "cajas", "rollos"];

const MOVEMENT_LABELS = {
  alta: { label: "Alta", className: "text-cyan-300" },
  entrada: { label: "Entrada", className: "text-emerald-300" },
  salida: { label: "Salida", className: "text-rose-300" },
  ajuste: { label: "Ajuste", className: "text-slate-300" },
} as const;

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Mexico_City",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const inputClass =
  "w-full bg-black/40 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-amber-500 focus:outline-none";

export default function InventoryClient({
  data,
  errorMessage,
}: {
  data: InventoryData | null;
  errorMessage: string | null;
}) {
  const [query, setQuery] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [adjusting, setAdjusting] = useState<InventoryItem | null>(null);

  const items = data?.items || [];
  const lowCount = items.filter((i) => i.isLow).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!onlyLow || i.isLow) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.sku.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q))
    );
  }, [items, query, onlyLow]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#0a0f1e", color: "#fff", border: "1px solid #1e293b" },
        }}
      />

      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <Boxes className="w-7 h-7 text-amber-400" />
            Inventario
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {items.length} insumo(s) ·{" "}
            <span className={lowCount > 0 ? "text-amber-300 font-semibold" : ""}>
              {lowCount} por reponer
            </span>
          </p>
        </div>
      </header>

      {errorMessage && (
        <div className="flex items-start gap-3 p-5 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{errorMessage}</p>
        </div>
      )}

      <NewAssetForm categories={data?.categories || []} />

      {/* BÚSQUEDA Y FILTRO */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, SKU o categoría"
            className={`${inputClass} pl-9`}
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyLow((v) => !v)}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
            onlyLow
              ? "bg-amber-500 text-black"
              : "bg-[#0a0f1e]/80 border border-slate-800 text-slate-300 hover:text-white"
          }`}
        >
          Solo por reponer ({lowCount})
        </button>
      </div>

      {/* TABLA */}
      <section className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-300">
              {items.length === 0 ? "Tu inventario está vacío" : "Sin resultados"}
            </p>
            <p className="text-xs text-slate-500">
              {items.length === 0
                ? "Agrega tus extintores, cartuchos, polvo holi y equipo de seguridad con el formulario de arriba."
                : "Prueba con otra búsqueda o quita el filtro."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-bold">Insumo</th>
                  <th className="py-3 px-4 font-bold hidden md:table-cell">Categoría</th>
                  <th className="py-3 px-4 font-bold">Existencia</th>
                  <th className="py-3 px-4 font-bold hidden sm:table-cell">Mínimo</th>
                  <th className="py-3 px-4 font-bold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visible.map((item) => (
                  <InventoryRow key={item.id} item={item} onAdjust={() => setAdjusting(item)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* HISTORIAL */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <History className="w-5 h-5 text-cyan-400" /> Últimos movimientos
        </h2>
        {(data?.movements || []).length === 0 ? (
          <div className="bg-[#0a0f1e]/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500">
            Aún no hay movimientos.
          </div>
        ) : (
          <ul className="bg-[#0a0f1e]/80 border border-slate-800 rounded-2xl divide-y divide-slate-800/70">
            {data!.movements.map((m) => (
              <li key={m.id} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className={`font-bold w-16 ${MOVEMENT_LABELS[m.type].className}`}>
                  {MOVEMENT_LABELS[m.type].label}
                </span>
                <span className="text-white font-semibold flex-1 min-w-[160px] truncate">
                  {m.assetName}
                </span>
                <span className="font-mono text-slate-300">
                  {m.delta > 0 ? `+${m.delta}` : m.delta} → {m.quantityAfter}
                </span>
                {m.note && <span className="text-xs text-slate-500 truncate max-w-[220px]">{m.note}</span>}
                <span className="text-xs text-slate-500 ml-auto">
                  {m.createdAt ? dateFormatter.format(new Date(m.createdAt)) : ""}
                  {m.userEmail ? ` · ${m.userEmail.split("@")[0]}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {adjusting && <AdjustModal item={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function NewAssetForm({ categories }: { categories: string[] }) {
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    unit: "pzas",
    quantity: "",
    minStock: "",
  });

  const allCategories = Array.from(new Set([...categories, ...CATEGORY_SUGGESTIONS]));

  const update = (field: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await createAsset({
        name: form.name,
        sku: form.sku,
        category: form.category,
        unit: form.unit,
        quantity: Number(form.quantity || 0),
        minStock: Number(form.minStock || 0),
      });
      if (result.ok) {
        toast.success("Insumo agregado");
        setForm({ name: "", sku: "", category: form.category, unit: form.unit, quantity: "", minStock: "" });
      } else {
        toast.error(result.error || "No se pudo agregar");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5 space-y-4"
    >
      <h2 className="text-sm font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
        <PackagePlus className="w-4 h-4" /> Agregar insumo
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Nombre</label>
          <input
            required
            value={form.name}
            onChange={(e) => update("name")(e.target.value)}
            placeholder="Ej. Extintor humo azul 2 kg"
            maxLength={120}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">SKU</label>
          <input
            required
            value={form.sku}
            onChange={(e) => update("sku")(e.target.value.toUpperCase())}
            placeholder="EXT-AZUL-01"
            maxLength={40}
            className={`${inputClass} font-mono`}
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Categoría</label>
          <input
            list="inventory-categories"
            value={form.category}
            onChange={(e) => update("category")(e.target.value)}
            placeholder="Humo y extintores"
            maxLength={60}
            className={inputClass}
          />
          <datalist id="inventory-categories">
            {allCategories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Existencia</label>
            <input
              type="number"
              min={0}
              step={1}
              value={form.quantity}
              onChange={(e) => update("quantity")(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Mínimo</label>
            <input
              type="number"
              min={0}
              step={1}
              value={form.minStock}
              onChange={(e) => update("minStock")(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Unidad</label>
          <div className="flex gap-2">
            <input
              list="inventory-units"
              value={form.unit}
              onChange={(e) => update("unit")(e.target.value)}
              maxLength={20}
              className={inputClass}
            />
            <datalist id="inventory-units">
              {UNIT_SUGGESTIONS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={isPending}
              aria-label="Agregar insumo"
              className="shrink-0 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black disabled:opacity-60"
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Agregar"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function InventoryRow({ item, onAdjust }: { item: InventoryItem; onAdjust: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [editingMin, setEditingMin] = useState(false);
  const [minDraft, setMinDraft] = useState(String(item.minStock));
  const [confirmArchive, setConfirmArchive] = useState(false);

  const saveMin = () => {
    startTransition(async () => {
      const result = await updateMinStock(item.id, Number(minDraft));
      if (result.ok) {
        toast.success("Mínimo actualizado");
        setEditingMin(false);
      } else {
        toast.error(result.error || "No se pudo actualizar");
      }
    });
  };

  const archive = () => {
    startTransition(async () => {
      const result = await archiveAsset(item.id);
      if (result.ok) toast.success("Insumo archivado");
      else toast.error(result.error || "No se pudo archivar");
      setConfirmArchive(false);
    });
  };

  return (
    <tr className={item.isLow ? "bg-amber-500/[0.04]" : ""}>
      <td className="py-3 px-4">
        <p className="font-semibold text-white">{item.name}</p>
        <p className="text-[11px] font-mono text-slate-500">{item.sku}</p>
      </td>
      <td className="py-3 px-4 text-slate-400 hidden md:table-cell">{item.category}</td>
      <td className="py-3 px-4">
        <span className={`font-black text-base ${item.isLow ? "text-amber-300" : "text-white"}`}>
          {item.quantity}
        </span>{" "}
        <span className="text-slate-500 text-xs">{item.unit}</span>
        {item.isLow && (
          <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3" /> Reponer
          </span>
        )}
      </td>
      <td className="py-3 px-4 hidden sm:table-cell">
        {editingMin ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={minDraft}
              onChange={(e) => setMinDraft(e.target.value)}
              className="w-20 bg-black/40 border border-slate-700 rounded-lg px-2 py-1 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
            <button type="button" onClick={saveMin} disabled={isPending} className="text-xs font-bold text-amber-400">
              Guardar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditingMin(true)}
            className="text-slate-300 hover:text-white underline decoration-dotted underline-offset-4"
          >
            {item.minStock} {item.unit}
          </button>
        )}
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center justify-end gap-2">
          {isPending && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
          <button
            type="button"
            onClick={onAdjust}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
          >
            Mover
          </button>
          {confirmArchive ? (
            <>
              <button type="button" onClick={archive} className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
                Archivar
              </button>
              <button type="button" onClick={() => setConfirmArchive(false)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300" aria-label="Cancelar">
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmArchive(true)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-500 hover:text-rose-300"
              aria-label="Archivar insumo"
            >
              <Archive className="w-4 h-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function AdjustModal({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState("1");
  const [note, setNote] = useState("");

  const submit = (direction: 1 | -1) => {
    const qty = Number(amount);
    if (!Number.isInteger(qty) || qty <= 0) {
      toast.error("Escribe una cantidad entera mayor a 0");
      return;
    }
    startTransition(async () => {
      const result = await adjustStock(item.id, qty * direction, note);
      if (result.ok) {
        toast.success(direction > 0 ? `Entrada de ${qty} ${item.unit}` : `Salida de ${qty} ${item.unit}`);
        onClose();
      } else {
        toast.error(result.error || "No se pudo registrar");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-md bg-[#0a0f1e] border border-slate-700 rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">Movimiento</p>
            <h3 className="text-lg font-black text-white">{item.name}</h3>
            <p className="text-sm text-slate-400">
              Existencia actual: <span className="text-white font-bold">{item.quantity} {item.unit}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Cantidad ({item.unit})</label>
            <input
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Motivo (opcional)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              placeholder="Ej. Compra a proveedor · Evento familia López"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => submit(1)}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm disabled:opacity-60"
          >
            <ArrowDownToLine className="w-4 h-4" /> Entrada
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => submit(-1)}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-sm disabled:opacity-60"
          >
            <ArrowUpFromLine className="w-4 h-4" /> Salida
          </button>
        </div>
      </div>
    </div>
  );
}
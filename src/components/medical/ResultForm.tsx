"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Lock, ShieldCheck } from "lucide-react";
import {
  MEDICAL_RESULTS,
  MEDICAL_RESULT_LABELS,
  type MedicalResult,
} from "@/lib/medical/results";

export default function ResultForm({ token }: { token: string }) {
  const [result, setResult] = useState<MedicalResult | "">("");
  const [resultConfirm, setResultConfirm] = useState<MedicalResult | "">("");
  const [professionalName, setProfessionalName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const mismatch = result !== "" && resultConfirm !== "" && result !== resultConfirm;
  const canSubmit =
    result !== "" && resultConfirm === result && confirmed && !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/secreto/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          token,
          result,
          resultConfirm,
          professionalName,
          confirmed,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setError(data.error || "No se pudo registrar. Intenta de nuevo.");
        setSubmitting(false);
        return;
      }

      // Se borra el resultado de la memoria de la página
      setResult("");
      setResultConfirm("");
      setDone(true);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="text-center space-y-4 py-6">
        <div className="w-16 h-16 mx-auto rounded-full border-2 border-emerald-500/40 bg-emerald-500/10 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="text-xl font-black">Resultado registrado</h2>
        <p className="text-sm text-slate-400 max-w-sm mx-auto">
          Gracias. El resultado quedó cifrado y solo lo verá nuestro equipo de montaje el día del evento. Ya puedes cerrar esta página.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-white mb-3">
          1. Selecciona el resultado
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MEDICAL_RESULTS.map((option) => (
            <label
              key={option}
              className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                result === option
                  ? "border-cyan-400 bg-cyan-400/10"
                  : "border-slate-700 hover:border-slate-500 bg-black/30"
              }`}
            >
              <input
                type="radio"
                name="result"
                value={option}
                checked={result === option}
                onChange={() => {
                  setResult(option);
                  setResultConfirm("");
                }}
                className="w-4 h-4 text-cyan-500 focus:ring-cyan-500/50"
              />
              <span className="text-sm font-semibold">
                {MEDICAL_RESULT_LABELS[option]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="resultConfirm" className="block text-sm font-bold text-white">
          2. Confírmalo seleccionándolo de nuevo
        </label>
        <select
          id="resultConfirm"
          value={resultConfirm}
          disabled={result === ""}
          onChange={(e) => setResultConfirm(e.target.value as MedicalResult | "")}
          className={`w-full bg-black/40 border rounded-xl p-4 text-white focus:outline-none disabled:opacity-50 ${
            mismatch ? "border-rose-500" : "border-slate-700 focus:border-cyan-500"
          }`}
        >
          <option value="">Selecciona otra vez…</option>
          {MEDICAL_RESULTS.map((option) => (
            <option key={option} value={option}>
              {MEDICAL_RESULT_LABELS[option]}
            </option>
          ))}
        </select>
        {mismatch && (
          <p className="text-xs text-rose-400">
            Las dos selecciones no coinciden. Revisa el resultado.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="professionalName" className="block text-sm font-bold text-white">
          3. Médico o laboratorio <span className="text-slate-500 font-normal">(opcional)</span>
        </label>
        <input
          id="professionalName"
          value={professionalName}
          onChange={(e) => setProfessionalName(e.target.value)}
          maxLength={120}
          autoComplete="off"
          placeholder="Ej. Dra. Martínez · Laboratorio Central"
          className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-1 w-5 h-5 rounded border-slate-700 bg-black/40 text-cyan-500 focus:ring-cyan-500/50"
        />
        <span className="text-sm text-slate-300">
          Confirmo que el resultado es correcto. Entiendo que una vez enviado no se puede modificar desde este enlace.
        </span>
      </label>

      {error && (
        <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-black font-black uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" /> Registrando…
          </>
        ) : (
          <>
            <Lock className="w-5 h-5" /> Registrar resultado
          </>
        )}
      </button>

      <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        Se guarda cifrado. La familia no puede verlo desde aquí.
      </p>
    </form>
  );
}
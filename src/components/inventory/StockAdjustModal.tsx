"use client";

import React, { useState } from "react";
import { X, ArrowUpCircle, ArrowDownCircle, Loader2 } from "lucide-react";
import type { ProductDTO } from "@/lib/types";

interface StockAdjustModalProps {
  product: ProductDTO | null;
  onClose: () => void;
  onSaved: () => void;
}

export function StockAdjustModal({ product, onClose, onSaved }: StockAdjustModalProps) {
  const [mode, setMode] = useState<"ENTRADA" | "MERMA">("ENTRADA");
  const [qty, setQty] = useState("10");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!product) return null;

  const numQty = Math.max(0, Math.round(Number(qty) || 0));
  const delta = mode === "ENTRADA" ? numQty : -numQty;
  const projectedStock = Math.max(0, product.stock + delta);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numQty <= 0) {
      setError("Ingresa una cantidad mayor a 0");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stockDelta: delta,
          movementType: mode,
          movementReason:
            reason.trim() ||
            (mode === "ENTRADA"
              ? "Compra / reposición de proveedor"
              : "Merma o ajuste de salida"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo ajustar el stock");
      window.dispatchEvent(new Event("pos:data-updated"));
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error ajustando stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8]">
          <h3 className="font-bold text-base text-[#1C1917]">Ajustar Inventario</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFAF8] border border-[#E7E5E0]">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-12 h-12 rounded-lg object-cover border border-stone-200 bg-white"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm text-[#1C1917] truncate">
                {product.name}
              </p>
              <p className="text-xs text-stone-500">
                Stock actual:{" "}
                <strong className="font-money text-stone-800">{product.stock}</strong>{" "}
                ({product.unit})
              </p>
            </div>
          </div>

          {error ? (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode("ENTRADA")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                mode === "ENTRADA"
                  ? "bg-[#ECFDF5] border-[#15803D] text-[#15803D]"
                  : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              Surtir / Entrada (+)
            </button>
            <button
              type="button"
              onClick={() => setMode("MERMA")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                mode === "MERMA"
                  ? "bg-red-50 border-red-500 text-red-700"
                  : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              Merma / Salida (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Cantidad
            </label>
            <input
              type="number"
              min={1}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base font-bold focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
            <div className="flex gap-2 mt-2">
              {[5, 10, 12, 24].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQty(String(preset))}
                  className="font-money flex-1 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-700 transition-colors"
                >
                  {mode === "ENTRADA" ? "+" : "-"}
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Motivo (opcional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                mode === "ENTRADA"
                  ? "Ej: Pedido proveedor martes"
                  : "Ej: Producto vencido o dañado"
              }
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
            <span className="text-stone-600 font-medium">Nuevo stock resultante:</span>
            <span className="font-money text-base font-bold text-[#1C1917]">
              {projectedStock} <span className="text-xs font-normal text-stone-500">und</span>
            </span>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#15803D] text-white hover:bg-[#166534] disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Aplicar ajuste
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

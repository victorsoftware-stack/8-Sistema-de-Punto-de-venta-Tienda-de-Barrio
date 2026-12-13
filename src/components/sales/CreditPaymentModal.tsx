"use client";

import React, { useState } from "react";
import { X, Wallet, Loader2, CheckCircle2 } from "lucide-react";
import type { SaleDTO } from "@/lib/types";
import { formatCOP, formatDateTime, getPaymentMethodInfo } from "@/lib/formatters";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

interface CreditPaymentModalProps {
  sale: SaleDTO | null;
  onClose: () => void;
  onSaved: () => void;
}

export function CreditPaymentModal({ sale, onClose, onSaved }: CreditPaymentModalProps) {
  const { locale } = useAppPreferences();
  const isEn = locale === "en";

  const remaining = sale ? Math.max(0, sale.total - sale.amountPaid) : 0;
  const [amount, setAmount] = useState(String(remaining));
  const [paymentMethod, setPaymentMethod] = useState<"EFECTIVO" | "NEQUI" | "DAVIPLATA" | "TARJETA">("EFECTIVO");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sale) return null;

  const numAmount = Math.max(0, Math.round(Number(amount) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (numAmount <= 0 || numAmount > remaining) {
      setError(
        isEn
          ? `Enter an amount between $1 and ${formatCOP(remaining)}`
          : `Ingresa un abono entre $1 y ${formatCOP(remaining)}`
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/sales/${sale.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numAmount,
          paymentMethod,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8]">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-base text-[#1C1917]">
              {isEn ? "Record Credit Payment" : "Registrar Abono de Fiado"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-amber-800 font-medium">
                {isEn ? "Customer" : "Cliente"}:
              </span>
              <span className="font-bold text-amber-900">
                {sale.customerName || sale.receiptNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-800">
                {isEn ? "Total sale" : "Total venta"}:
              </span>
              <span className="font-money font-semibold">{formatCOP(sale.total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-800">
                {isEn ? "Already paid" : "Abonado"}:
              </span>
              <span className="font-money font-semibold text-emerald-700">
                {formatCOP(sale.amountPaid)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-amber-200 text-sm font-extrabold">
              <span className="text-amber-900">
                {isEn ? "Remaining balance" : "Saldo pendiente"}:
              </span>
              <span className="font-money text-amber-900">{formatCOP(remaining)}</span>
            </div>
          </div>

          {error ? (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {error}
            </div>
          ) : null}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-stone-700">
                {isEn ? "Payment amount (COP)" : "Valor del abono (COP)"}
              </label>
              <button
                type="button"
                onClick={() => setAmount(String(remaining))}
                className="text-xs font-semibold text-[#15803D] hover:underline"
              >
                {isEn ? "Pay full balance" : "Pagar saldo completo"}
              </button>
            </div>
            <input
              type="number"
              min={1}
              max={remaining}
              step={50}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-lg font-bold focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              {isEn ? "Method" : "Medio de pago"}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["EFECTIVO", "NEQUI", "DAVIPLATA", "TARJETA"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                    paymentMethod === m
                      ? "bg-[#ECFDF5] border-[#15803D] text-[#15803D]"
                      : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {getPaymentMethodInfo(m).label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              {isEn ? "Note (optional)" : "Nota (opcional)"}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isEn ? "e.g. Partial payment" : "Ej: Abono quincena"}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {sale.creditPayments && sale.creditPayments.length > 0 ? (
            <div className="pt-2 border-t border-[#E7E5E0] space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-stone-500">
                {isEn ? "Previous payments" : "Abonos anteriores"}
              </p>
              <div className="max-h-28 overflow-y-auto space-y-1">
                {sale.creditPayments.map((cp) => (
                  <div
                    key={cp.id}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-[#FAFAF8]"
                  >
                    <span className="text-stone-600">
                      {formatDateTime(cp.createdAt)} · {getPaymentMethodInfo(cp.paymentMethod).label}
                    </span>
                    <span className="font-money font-bold text-[#15803D]">
                      +{formatCOP(cp.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E7E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100"
            >
              {isEn ? "Cancel" : "Cancelar"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-[#15803D] text-white hover:bg-[#166534] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {isEn ? "Save Payment" : "Registrar Abono"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

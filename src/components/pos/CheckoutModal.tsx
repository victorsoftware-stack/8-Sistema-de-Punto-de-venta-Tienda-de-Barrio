"use client";

import React, { useState } from "react";
import {
  X,
  Banknote,
  Smartphone,
  CreditCard,
  BookOpen,
  Loader2,
  Check,
} from "lucide-react";
import { formatCOP, type PaymentMethodValue } from "@/lib/formatters";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

interface CheckoutModalProps {
  open: boolean;
  total: number;
  subtotal: number;
  discount: number;
  itemCount: number;
  onClose: () => void;
  onConfirm: (payload: {
    paymentMethod: PaymentMethodValue;
    amountPaid: number;
    customerName: string;
    notes: string;
  }) => Promise<void>;
}

const METHODS: {
  value: PaymentMethodValue;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "EFECTIVO", label: "Efectivo", subtitle: "Calcula devuelta", icon: Banknote },
  { value: "NEQUI", label: "Nequi", subtitle: "Transferencia / QR", icon: Smartphone },
  { value: "DAVIPLATA", label: "Daviplata", subtitle: "Transferencia / QR", icon: Smartphone },
  { value: "TARJETA", label: "Tarjeta", subtitle: "Débito / Crédito", icon: CreditCard },
  { value: "FIADO", label: "Fiado", subtitle: "Cuenta vecino", icon: BookOpen },
];

const BILL_PRESETS = [5000, 10000, 20000, 50000, 100000];

export function CheckoutModal({
  open,
  total,
  subtotal,
  discount,
  itemCount,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const { t } = useAppPreferences();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>("EFECTIVO");
  const [amountPaid, setAmountPaid] = useState<string>(String(total));
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const paidNum = Math.max(0, Math.round(Number(amountPaid) || 0));
  const change = paymentMethod === "EFECTIVO" ? paidNum - total : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (paymentMethod === "EFECTIVO" && paidNum < total) {
      setError("El monto recibido es menor que el total a cobrar.");
      return;
    }
    if (paymentMethod === "FIADO" && !customerName.trim()) {
      setError("Para ventas a Fiado, escribe el nombre del cliente.");
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm({
        paymentMethod,
        amountPaid:
          paymentMethod === "EFECTIVO"
            ? paidNum
            : paymentMethod === "FIADO"
            ? 0
            : total,
        customerName: customerName.trim(),
        notes: notes.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la venta");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8]">
          <div>
            <h2 className="text-lg font-extrabold text-[#1C1917]">{t("checkoutTitle")}</h2>
            <p className="text-xs text-stone-500">
              {itemCount} {itemCount === 1 ? t("unitInCart") : t("unitsInCart")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-200/70"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Total Banner */}
          <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200/90 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Total a cobrar
              </p>
              {discount > 0 ? (
                <p className="text-xs text-emerald-700 mt-0.5 font-money">
                  Subtotal {formatCOP(subtotal)} - Desc. {formatCOP(discount)}
                </p>
              ) : null}
            </div>
            <p className="font-money text-2xl sm:text-3xl font-extrabold text-[#15803D]">
              {formatCOP(total)}
            </p>
          </div>

          {error ? (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          ) : null}

          {/* Payment Method Grid */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-2">
              Método de pago
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(m.value);
                      if (m.value === "EFECTIVO") {
                        setAmountPaid(String(total));
                      }
                    }}
                    className={`flex items-center gap-2 p-2.5 sm:p-3 rounded-xl border text-left transition-all min-w-0 ${
                      active
                        ? "bg-[#ECFDF5] border-[#15803D] ring-1 ring-[#15803D] text-[#15803D]"
                        : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-tight truncate">{m.label}</p>
                      <p className="text-[10px] text-stone-500 truncate">{m.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Calculator */}
          {paymentMethod === "EFECTIVO" ? (
            <div className="space-y-3 p-4 rounded-xl bg-[#FAFAF8] border border-[#E7E5E0]">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-bold text-stone-700">
                  Efectivo recibido (COP)
                </label>
                <button
                  type="button"
                  onClick={() => setAmountPaid(String(total))}
                  className="text-xs font-semibold text-[#15803D] hover:underline"
                >
                  Pago exacto
                </button>
              </div>
              <input
                type="number"
                min={0}
                step={50}
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="font-money w-full px-4 py-3 rounded-xl border border-stone-300 bg-white text-xl font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              />
              <div className="flex flex-wrap gap-1.5">
                {BILL_PRESETS.filter((b) => b >= total || b === 50000 || b === 100000).map(
                  (bill) => (
                    <button
                      key={bill}
                      type="button"
                      onClick={() => setAmountPaid(String(bill))}
                      className="font-money px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-[#15803D] hover:text-[#15803D] text-xs font-semibold text-stone-700 transition-colors"
                    >
                      {formatCOP(bill)}
                    </button>
                  )
                )}
              </div>

              <div
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                  change < 0
                    ? "bg-red-50 border-red-200 text-red-700"
                    : "bg-white border-emerald-200 text-[#15803D]"
                }`}
              >
                <span className="text-xs font-bold">
                  {change < 0 ? "Falta por recibir" : "Devuelta / Cambio"}
                </span>
                <span className="font-money text-lg font-extrabold">
                  {formatCOP(Math.abs(change))}
                </span>
              </div>
            </div>
          ) : null}

          {/* Customer name (required for Fiado, optional otherwise) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Cliente {paymentMethod === "FIADO" ? "*" : "(opcional)"}
              </label>
              <input
                type="text"
                required={paymentMethod === "FIADO"}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={
                  paymentMethod === "FIADO"
                    ? "Ej: Don Carlos - Casa 12"
                    : "Nombre del vecino"
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Nota rápida (opcional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Domicilio / Bolsa"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100"
            >
              {t("back")}
            </button>
            <button
              type="submit"
              disabled={submitting || (paymentMethod === "EFECTIVO" && change < 0)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-[#15803D] text-white hover:bg-[#166534] shadow-sm transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              {t("confirmPayment")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

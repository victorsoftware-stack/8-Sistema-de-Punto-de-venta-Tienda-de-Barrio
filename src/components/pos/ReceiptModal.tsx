"use client";

import React, { useEffect, useState } from "react";
import { X, Printer, CheckCircle2, Ban } from "lucide-react";
import type { SaleDTO, StoreSettingsDTO } from "@/lib/types";
import {
  formatCOP,
  formatDateTime,
  getPaymentMethodInfo,
} from "@/lib/formatters";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

interface ReceiptModalProps {
  sale: SaleDTO | null;
  onClose: () => void;
  justCompleted?: boolean;
}

export function ReceiptModal({
  sale,
  onClose,
  justCompleted = false,
}: ReceiptModalProps) {
  const { t } = useAppPreferences();
  const [settings, setSettings] = useState<StoreSettingsDTO>({
    storeName: "LA TIENDITA POS",
    subtitle: "Tienda de Barrio · Mercado Fresco",
    taxId: "",
    address: "",
    phone: "",
    receiptFooter: "¡Gracias por apoyar el comercio de tu barrio!",
  });

  useEffect(() => {
    if (!sale) return;
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.storeName) setSettings(data);
      })
      .catch(() => {});
  }, [sale]);

  if (!sale) return null;

  const payment = getPaymentMethodInfo(sale.paymentMethod);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8]">
          <div className="flex items-center gap-2">
            {sale.status === "ANULADA" ? (
              <Ban className="w-5 h-5 text-red-600" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
            )}
            <h3 className="font-bold text-base text-[#1C1917]">
              {justCompleted ? t("saleSuccessTitle") : t("receiptTitle")}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto">
          {/* Printable Thermal Receipt */}
          <div
            id="printable-receipt"
            className="bg-[#FAFAF8] border border-dashed border-stone-300 rounded-xl p-5 space-y-4 text-sm"
          >
            <div className="text-center border-b border-dashed border-stone-300 pb-3">
              <p className="font-extrabold text-base tracking-tight text-[#1C1917]">
                {settings.storeName}
              </p>
              <p className="text-xs text-stone-500">{settings.subtitle}</p>
              {settings.taxId ? (
                <p className="font-money text-[11px] text-stone-500">NIT: {settings.taxId}</p>
              ) : null}
              {settings.address ? (
                <p className="text-[11px] text-stone-500">{settings.address}</p>
              ) : null}
              {settings.phone ? (
                <p className="font-money text-[11px] text-stone-500">Tel: {settings.phone}</p>
              ) : null}
              <p className="font-money text-xs font-semibold text-stone-700 mt-2">
                {sale.receiptNumber}
              </p>
              <p className="text-[11px] text-stone-500">
                {formatDateTime(sale.createdAt)}
              </p>
              {sale.status === "ANULADA" ? (
                <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700">
                  VENTA ANULADA
                </span>
              ) : null}
            </div>

            {sale.customerName ? (
              <div className="text-xs flex justify-between border-b border-dashed border-stone-300 pb-2">
                <span className="text-stone-500">Cliente:</span>
                <span className="font-semibold text-[#1C1917]">{sale.customerName}</span>
              </div>
            ) : null}

            <div className="space-y-2.5 border-b border-dashed border-stone-300 pb-3">
              <div className="grid grid-cols-[1fr_auto_auto] gap-2 text-[11px] font-bold uppercase text-stone-500">
                <span>Producto</span>
                <span className="text-right">Cant.</span>
                <span className="text-right">Subtotal</span>
              </div>
              {sale.items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[1fr_auto_auto] gap-2 items-start text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1C1917] leading-snug">
                      {item.productName}
                    </p>
                    <p className="font-money text-[11px] text-stone-500">
                      {formatCOP(item.unitPrice)} c/u
                    </p>
                  </div>
                  <span className="font-money font-semibold text-stone-700 text-right">
                    x{item.quantity}
                  </span>
                  <span className="font-money font-bold text-[#1C1917] text-right">
                    {formatCOP(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-money">{formatCOP(sale.subtotal)}</span>
              </div>
              {sale.discount > 0 ? (
                <div className="flex justify-between text-amber-700">
                  <span>Descuento</span>
                  <span className="font-money">-{formatCOP(sale.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-base font-extrabold text-[#1C1917] pt-1.5 border-t border-stone-300">
                <span>TOTAL</span>
                <span className="font-money text-[#15803D]">
                  {formatCOP(sale.total)}
                </span>
              </div>

              <div className="flex justify-between text-stone-600 pt-2">
                <span>Método de pago</span>
                <span className="font-semibold text-[#1C1917]">{payment.label}</span>
              </div>
              {sale.paymentMethod === "EFECTIVO" ? (
                <>
                  <div className="flex justify-between text-stone-600">
                    <span>Recibido</span>
                    <span className="font-money">{formatCOP(sale.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-800">
                    <span>Devuelta / Cambio</span>
                    <span className="font-money">{formatCOP(sale.changeAmount)}</span>
                  </div>
                </>
              ) : null}
            </div>

            <p className="text-center text-[11px] text-stone-400 pt-2 border-t border-dashed border-stone-300">
              {settings.receiptFooter || "¡Gracias por apoyar el comercio de tu barrio!"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-[#E7E5E0] bg-white">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#E7E5E0] text-stone-700 hover:bg-stone-50"
          >
            <Printer className="w-4 h-4" />
            {t("print")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#15803D] text-white hover:bg-[#166534]"
          >
            {justCompleted ? t("newSale") : t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Download,
  Eye,
  Ban,
  ReceiptText,
  Banknote,
  Smartphone,
  TrendingUp,
  BookOpen,
} from "lucide-react";
import type { SaleDTO } from "@/lib/types";
import {
  downloadCSV,
  formatCOP,
  formatDateTime,
  getPaymentMethodInfo,
  PAYMENT_METHODS,
} from "@/lib/formatters";
import { ReceiptModal } from "@/components/pos/ReceiptModal";
import { CreditPaymentModal } from "@/components/sales/CreditPaymentModal";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

const RANGES = [
  { value: "today", label: "Hoy" },
  { value: "7d", label: "Últimos 7 días" },
  { value: "30d", label: "Últimos 30 días" },
  { value: "all", label: "Todo el historial" },
];

export default function VentasPage() {
  const { t, locale, role } = useAppPreferences();
  const [sales, setSales] = useState<SaleDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30d");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState<SaleDTO | null>(null);
  const [creditSale, setCreditSale] = useState<SaleDTO | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        range,
        paymentMethod: paymentFilter,
        status: statusFilter,
      });
      const res = await fetch(`/api/sales?${params.toString()}`);
      const data = await res.json();
      setSales(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando ventas:", err);
    } finally {
      setLoading(false);
    }
  }, [range, paymentFilter, statusFilter]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) =>
        s.receiptNumber.toLowerCase().includes(q) ||
        (s.customerName?.toLowerCase().includes(q) ?? false) ||
        s.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  }, [sales, search]);

  const cashSummary = useMemo(() => {
    let completedCount = 0;
    let totalRevenue = 0;
    let totalProfit = 0;
    let cashTotal = 0;
    let digitalTotal = 0;
    let fiadoTotal = 0;

    for (const s of filteredSales) {
      if (s.status !== "COMPLETADA") continue;
      completedCount += 1;
      totalRevenue += s.total;
      totalProfit += s.profit;
      if (s.paymentMethod === "EFECTIVO") cashTotal += s.total;
      else if (s.paymentMethod === "FIADO") fiadoTotal += Math.max(0, s.total - s.amountPaid);
      else digitalTotal += s.total;
    }

    return {
      completedCount,
      totalRevenue,
      totalProfit,
      cashTotal,
      digitalTotal,
      fiadoTotal,
    };
  }, [filteredSales]);

  const handleCancelSale = async (sale: SaleDTO) => {
    const ok = window.confirm(
      `¿Anular el recibo ${sale.receiptNumber} por ${formatCOP(
        sale.total
      )}?\n\nEl stock de todos los productos vendidos será devuelto automáticamente al inventario.`
    );
    if (!ok) return;

    setCancellingId(sale.id);
    try {
      const res = await fetch(`/api/sales/${sale.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo anular la venta");
      setFeedback(`Venta ${sale.receiptNumber} anulada y stock reintegrado.`);
      setTimeout(() => setFeedback(null), 4000);
      window.dispatchEvent(new Event("pos:data-updated"));
      await loadSales();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error anulando venta");
    } finally {
      setCancellingId(null);
    }
  };

  const handleExportCSV = () => {
    downloadCSV(
      `ventas-tienda-${range}-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Recibo",
        "Fecha",
        "Estado",
        "Método de Pago",
        "Cliente",
        "Productos",
        "Subtotal (COP)",
        "Descuento (COP)",
        "Total (COP)",
        "Ganancia (COP)",
      ],
      filteredSales.map((s) => [
        s.receiptNumber,
        formatDateTime(s.createdAt),
        s.status,
        getPaymentMethodInfo(s.paymentMethod).label,
        s.customerName || "-",
        s.items.map((i) => `${i.productName} x${i.quantity}`).join(" | "),
        s.subtotal,
        s.discount,
        s.total,
        s.profit,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
            {t("salesTitle")}
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            {t("salesSubtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-[#E7E5E0] text-stone-700 hover:bg-stone-50 transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          {t("exportSalesCsv")}
        </button>
      </div>

      {feedback ? (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#15803D]">
          {feedback}
        </div>
      ) : null}

      {/* Range Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setRange(r.value)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              range === r.value
                ? "bg-[#15803D] text-white shadow-xs"
                : "bg-white border border-[#E7E5E0] text-stone-600 hover:bg-stone-50"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Cash Register Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium">{t("totalSold")}</span>
            <ReceiptText className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="font-money text-xl font-extrabold text-[#1C1917]">
            {formatCOP(cashSummary.totalRevenue)}
          </p>
          <p className="text-[11px] text-stone-500 font-money">
            {cashSummary.completedCount} {t("completedSales")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium">{t("netProfit")}</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-money text-xl font-extrabold text-[#15803D]">
            {formatCOP(cashSummary.totalProfit)}
          </p>
          <p className="text-[11px] text-emerald-700 font-money">
            {t("colMargin")}:{" "}
            {cashSummary.totalRevenue > 0
              ? ((cashSummary.totalProfit / cashSummary.totalRevenue) * 100).toFixed(1)
              : "0.0"}
            %
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium">{t("cashInRegister")}</span>
            <Banknote className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-money text-xl font-extrabold text-[#1C1917]">
            {formatCOP(cashSummary.cashTotal)}
          </p>
          <p className="text-[11px] text-stone-500">{t("expectedCash")}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium">{t("digitalPayments")}</span>
            <Smartphone className="w-4 h-4 text-fuchsia-600" />
          </div>
          <p className="font-money text-xl font-extrabold text-[#1C1917]">
            {formatCOP(cashSummary.digitalTotal)}
          </p>
          <p className="text-[11px] text-stone-500">{t("digitalPaymentsDesc")}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium">{t("creditToCollect")}</span>
            <BookOpen className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-money text-xl font-extrabold text-amber-700">
            {formatCOP(cashSummary.fiadoTotal)}
          </p>
          <p className="text-[11px] text-amber-700">{t("creditDesc")}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchSalesPlaceholder")}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#FAFAF8] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="all">Método: Todos</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.value} value={pm.value}>
                {pm.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="all">Estado: Todas</option>
            <option value="COMPLETADA">Completadas</option>
            <option value="ANULADA">Anuladas</option>
          </select>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-stone-500">
            Cargando historial de ventas...
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="p-12 text-center space-y-1">
            <p className="font-bold text-stone-700">No hay ventas en este filtro</p>
            <p className="text-xs text-stone-500">
              Prueba ampliando el rango de fechas o registra una venta en el Punto de Venta.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7E5E0] bg-[#FAFAF8] text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-3">Recibo y Fecha</th>
                  <th className="py-3.5 px-3">Productos Vendidos</th>
                  <th className="py-3.5 px-3">Pago</th>
                  <th className="py-3.5 px-3 text-right">Total</th>
                  <th className="py-3.5 px-3 text-right">Ganancia</th>
                  <th className="py-3.5 px-3 text-center">Estado</th>
                  <th className="py-3.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredSales.map((sale) => {
                  const payment = getPaymentMethodInfo(sale.paymentMethod);
                  const isCancelled = sale.status === "ANULADA";

                  return (
                    <tr
                      key={sale.id}
                      className={`hover:bg-[#FAFAF8]/80 transition-colors ${
                        isCancelled ? "opacity-65" : ""
                      }`}
                    >
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-money text-xs font-bold text-[#1C1917]">
                          {sale.receiptNumber}
                        </p>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          {formatDateTime(sale.createdAt)}
                        </p>
                        {sale.customerName ? (
                          <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                            Cliente: {sale.customerName}
                          </p>
                        ) : null}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2 shrink-0">
                            {sale.items.slice(0, 3).map((item) => (
                              <img
                                key={item.id}
                                src={item.product?.imageUrl || "/products/arroz-500g.jpg"}
                                alt={item.productName}
                                className="w-8 h-8 rounded-lg object-cover border-2 border-white bg-[#FAFAF8]"
                              />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1C1917] truncate max-w-[190px] 2xl:max-w-[260px]">
                              {sale.items
                                .map((i) => `${i.productName} (x${i.quantity})`)
                                .join(", ")}
                            </p>
                            <p className="text-[11px] text-stone-500 font-money">
                              {sale.items.reduce((a, b) => a + b.quantity, 0)} unidades
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${payment.badgeClass}`}
                        >
                          {payment.label}
                        </span>
                        {sale.paymentMethod === "FIADO" && !isCancelled ? (
                          <p className="font-money text-[10px] font-bold mt-1">
                            {sale.total - sale.amountPaid <= 0 ? (
                              <span className="text-emerald-700">
                                {locale === "en" ? "Paid in full" : "Pagado"}
                              </span>
                            ) : (
                              <span className="text-amber-700">
                                {locale === "en" ? "Due: " : "Saldo: "}
                                {formatCOP(sale.total - sale.amountPaid)}
                              </span>
                            )}
                          </p>
                        ) : null}
                      </td>

                      <td className="py-3 px-3 text-right font-money font-extrabold text-[#1C1917] whitespace-nowrap">
                        {formatCOP(sale.total)}
                      </td>

                      <td className="py-3 px-3 text-right font-money font-semibold text-[#15803D] whitespace-nowrap">
                        {isCancelled ? "$ 0" : formatCOP(sale.profit)}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isCancelled
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {isCancelled ? "Anulada" : "Completada"}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {sale.paymentMethod === "FIADO" &&
                          !isCancelled &&
                          sale.total - sale.amountPaid > 0 ? (
                            <button
                              type="button"
                              onClick={() => setCreditSale(sale)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                            >
                              {locale === "en" ? "Pay" : "Abonar"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setSelectedSale(sale)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {t("receiptBtn")}
                          </button>
                          {!isCancelled && role === "OWNER" ? (
                            <button
                              type="button"
                              disabled={cancellingId === sale.id}
                              onClick={() => handleCancelSale(sale)}
                              title="Anular venta y reintegrar stock"
                              className="p-1.5 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReceiptModal
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
      />

      <CreditPaymentModal
        key={creditSale?.id ?? "closed"}
        sale={creditSale}
        onClose={() => setCreditSale(null)}
        onSaved={() => {
          loadSales();
          setFeedback(
            locale === "en"
              ? "Credit payment recorded successfully."
              : "Abono de fiado registrado correctamente."
          );
          setTimeout(() => setFeedback(null), 3500);
        }}
      />
    </div>
  );
}

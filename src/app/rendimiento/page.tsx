"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import type { AnalyticsResponse } from "@/lib/types";
import {
  formatCOP,
  formatNumber,
  formatPercent,
  getPaymentMethodInfo,
} from "@/lib/formatters";
import { PerformanceTables } from "@/components/analytics/PerformanceTables";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

const RANGES = [
  { value: "today", label: "Hoy" },
  { value: "7d", label: "Últimos 7 días" },
  { value: "30d", label: "Últimos 30 días" },
  { value: "all", label: "Histórico" },
];

export default function RendimientoPage() {
  const { t } = useAppPreferences();
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?range=${range}`);
      const json = await res.json();
      if (res.ok) setData(json);
    } catch (err) {
      console.error("Error cargando analítica:", err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const currentRangeLabel =
    RANGES.find((r) => r.value === range)?.label ?? "Últimos 30 días";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
            {t("performanceTitle")}
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            {t("performanceSubtitle")}
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-[#E7E5E0] self-start sm:self-auto shrink-0 overflow-x-auto max-w-full">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                range === r.value
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-2xl border border-[#E7E5E0] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 4 Main KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  {t("salesRevenue")}
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p className="font-money text-2xl font-extrabold text-[#1C1917]">
                {formatCOP(data.summary.totalRevenue)}
              </p>
              <p className="text-xs text-stone-500 font-money">
                {data.summary.salesCount} ventas ·{" "}
                {formatNumber(data.summary.totalUnitsSold)} unidades
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  {t("realNetProfit")}
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="font-money text-2xl font-extrabold text-[#15803D]">
                {formatCOP(data.summary.totalProfit)}
              </p>
              <p className="text-xs text-emerald-700 font-semibold font-money">
                Margen promedio: {formatPercent(data.summary.averageMargin)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  {t("avgTicket")}
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <p className="font-money text-2xl font-extrabold text-[#1C1917]">
                {formatCOP(data.summary.averageTicket)}
              </p>
              <p className="text-xs text-stone-500">
                Valor promedio por compra
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  {t("inventoryHealth")}
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <p className="font-money text-2xl font-extrabold text-[#1C1917]">
                {data.summary.lowStockCount + data.summary.outOfStockCount}{" "}
                <span className="text-sm font-sans font-semibold text-stone-500">
                  alertas
                </span>
              </p>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500 font-money">
                  Stock venta: {formatCOP(data.summary.inventoryValueSale)}
                </span>
                <Link
                  href="/inventario?stock=low"
                  className="inline-flex items-center gap-0.5 font-bold text-[#15803D] hover:underline"
                >
                  Ver <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5">
            {/* Revenue vs Profit Trend */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#1C1917]">
                    {t("salesVsProfitTitle")}
                  </h2>
                  <p className="text-xs text-stone-500">
                    {t("salesVsProfitSub")}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-stone-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
                    Ventas
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-stone-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                    Ganancia
                  </span>
                </div>
              </div>

              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.dailyTrend}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#15803D" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#15803D" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D97706" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#78716C" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#78716C" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) =>
                        v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`
                      }
                      width={55}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7E5E0",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                      formatter={(value: unknown, name: unknown) => [
                        formatCOP(Number(value) || 0),
                        name === "revenue" ? "Ventas" : "Ganancia Neta",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#15803D"
                      strokeWidth={2.5}
                      fill="url(#revGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      stroke="#D97706"
                      strokeWidth={2.5}
                      fill="url(#profGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Bar Chart + Payment Methods */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-base font-extrabold text-[#1C1917]">
                  {t("salesByCatTitle")}
                </h2>
                <p className="text-xs text-stone-500">
                  {t("salesByCatSub")}
                </p>

                <div className="h-[175px] w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.categoryPerformance}
                      layout="vertical"
                      margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#F5F5F4"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        hide
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={118}
                        tick={{ fontSize: 11, fill: "#44403C", fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          borderColor: "#E7E5E0",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                        formatter={(value: unknown) => [
                          formatCOP(Number(value) || 0),
                          "Ingresos",
                        ]}
                      />
                      <Bar dataKey="revenue" radius={[0, 8, 8, 0]} barSize={20}>
                        {data.categoryPerformance.map((entry) => (
                          <Cell key={entry.categoryId} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Payment Methods Mini Breakdown */}
              <div className="pt-4 border-t border-[#E7E5E0] space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Recaudo por método de pago
                </p>
                {data.paymentSummary.length === 0 ? (
                  <p className="text-xs text-stone-400">Sin ventas en este rango.</p>
                ) : (
                  <div className="space-y-2">
                    {data.paymentSummary.map((pm) => {
                      const info = getPaymentMethodInfo(pm.paymentMethod);
                      return (
                        <div
                          key={pm.paymentMethod}
                          className="flex items-center justify-between text-xs gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${info.badgeClass}`}
                            >
                              {info.label}
                            </span>
                            <span className="text-stone-400 font-money text-[11px]">
                              ({pm.count})
                            </span>
                          </div>
                          <div className="text-right font-money">
                            <span className="font-bold text-[#1C1917]">
                              {formatCOP(pm.total)}
                            </span>
                            <span className="text-stone-400 ml-1.5 text-[11px]">
                              {formatPercent(pm.share)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Performance Tables (TanStack Table) */}
          <PerformanceTables
            products={data.productPerformance}
            categories={data.categoryPerformance}
            rangeLabel={currentRangeLabel}
          />
        </>
      )}
    </div>
  );
}

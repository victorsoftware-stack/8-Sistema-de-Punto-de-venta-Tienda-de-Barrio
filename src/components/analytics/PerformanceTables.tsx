"use client";

import React, { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Search,
  Download,
  Trophy,
  Flame,
  TrendingUp,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { CategoryPerformanceRow, ProductPerformanceRow } from "@/lib/types";
import {
  downloadCSV,
  formatCOP,
  formatNumber,
  formatPercent,
  getStockStatus,
} from "@/lib/formatters";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

interface PerformanceTablesProps {
  products: ProductPerformanceRow[];
  categories: CategoryPerformanceRow[];
  rangeLabel: string;
}

type TableViewTab = "all" | "top_sold" | "top_profit" | "low_rotation";

const columnHelper = createColumnHelper<ProductPerformanceRow>();

export function PerformanceTables({
  products,
  categories,
  rangeLabel,
}: PerformanceTablesProps) {
  const { t } = useAppPreferences();
  const [activeTab, setActiveTab] = useState<TableViewTab>("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "revenue", desc: true },
  ]);

  const handleTabChange = (tab: TableViewTab) => {
    setActiveTab(tab);
    if (tab === "all") setSorting([{ id: "revenue", desc: true }]);
    if (tab === "top_sold") setSorting([{ id: "unitsSold", desc: true }]);
    if (tab === "top_profit") setSorting([{ id: "profit", desc: true }]);
    if (tab === "low_rotation") setSorting([{ id: "unitsSold", desc: false }]);
  };

  const tabData = useMemo(() => {
    if (activeTab === "low_rotation") {
      return products.filter((p) => p.unitsSold <= 3);
    }
    if (activeTab === "top_sold" || activeTab === "top_profit") {
      return products.filter((p) => p.unitsSold > 0);
    }
    return products;
  }, [products, activeTab]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Producto",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-3 min-w-[210px]">
              <img
                src={row.imageUrl}
                alt={row.name}
                className="w-10 h-10 rounded-xl object-cover border border-[#E7E5E0] bg-[#FAFAF8] shrink-0"
              />
              <div className="min-w-0">
                <p className="font-bold text-xs text-[#1C1917] leading-snug">
                  {row.name}
                </p>
                <p className="text-[11px] text-stone-500">
                  <span className="font-money">{row.sku}</span> · {row.categoryName}
                </p>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("unitsSold", {
        header: "Und. Vendidas",
        cell: (info) => (
          <span className="font-money font-bold text-[#1C1917]">
            {formatNumber(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("revenue", {
        header: "Ingresos",
        cell: (info) => (
          <span className="font-money font-bold text-[#1C1917]">
            {formatCOP(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("cost", {
        header: "Costo Vendido",
        cell: (info) => (
          <span className="font-money text-stone-500">
            {formatCOP(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("profit", {
        header: "Ganancia Neta",
        cell: (info) => (
          <span className="font-money font-extrabold text-[#15803D]">
            {formatCOP(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("marginPercent", {
        header: "Margen %",
        cell: (info) => {
          const val = info.getValue();
          return (
            <span
              className={`font-money inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                val >= 28
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : val >= 18
                  ? "bg-stone-100 text-stone-700"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {formatPercent(val)}
            </span>
          );
        },
      }),
      columnHelper.accessor("revenueShare", {
        header: "% Ventas",
        cell: (info) => {
          const share = info.getValue();
          return (
            <div className="min-w-[84px]">
              <div className="flex items-center justify-between text-[11px] font-money text-stone-600 mb-1">
                <span>{formatPercent(share)}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#15803D]"
                  style={{ width: `${Math.min(100, Math.max(share, 0))}%` }}
                />
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("stock", {
        header: "Stock Actual",
        cell: (info) => {
          const row = info.row.original;
          const status = getStockStatus(row.stock, row.minStock);
          return (
            <span
              className={`font-money inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                status === "AGOTADO"
                  ? "bg-red-50 text-red-700 border border-red-200"
                  : status === "BAJO"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-stone-100 text-stone-700"
              }`}
            >
              {row.stock}
            </span>
          );
        },
      }),
    ],
    []
  );

  const table = useReactTable({
    data: tabData,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  const totals = useMemo(() => {
    const rows = table.getFilteredRowModel().rows;
    let units = 0;
    let revenue = 0;
    let cost = 0;
    let profit = 0;
    for (const r of rows) {
      units += r.original.unitsSold;
      revenue += r.original.revenue;
      cost += r.original.cost;
      profit += r.original.profit;
    }
    return {
      units,
      revenue,
      cost,
      profit,
      margin: revenue > 0 ? (profit / revenue) * 100 : 0,
    };
  }, [table, tabData, globalFilter]);

  const handleExportProductsCSV = () => {
    downloadCSV(
      `rendimiento-productos-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "SKU",
        "Producto",
        "Categoría",
        "Unidades Vendidas",
        "Ingresos (COP)",
        "Costo (COP)",
        "Ganancia Neta (COP)",
        "Margen %",
        "Participación %",
        "Stock Actual",
      ],
      table.getFilteredRowModel().rows.map((r) => {
        const p = r.original;
        return [
          p.sku,
          p.name,
          p.categoryName,
          p.unitsSold,
          p.revenue,
          p.cost,
          p.profit,
          p.marginPercent.toFixed(1),
          p.revenueShare.toFixed(1),
          p.stock,
        ];
      })
    );
  };

  const handleExportCategoriesCSV = () => {
    downloadCSV(
      `rendimiento-categorias-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Categoría",
        "Productos",
        "Unidades Vendidas",
        "Ingresos (COP)",
        "Ganancia Neta (COP)",
        "Margen %",
        "Participación %",
      ],
      categories.map((c) => [
        c.name,
        c.productCount,
        c.unitsSold,
        c.revenue,
        c.profit,
        c.marginPercent.toFixed(1),
        c.revenueShare.toFixed(1),
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Product Performance Table */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E7E5E0] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#1C1917]">
                {t("productPerfTableTitle")}
              </h2>
              <p className="text-xs text-stone-500">
                {t("productPerfTableSub")} {rangeLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportProductsCSV}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#FAFAF8] border border-[#E7E5E0] text-stone-700 hover:bg-stone-100 self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              {t("exportCsv")}
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Analytical Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: t("tabGeneral"), icon: Trophy },
                { id: "top_sold", label: t("tabTopSold"), icon: Flame },
                { id: "top_profit", label: t("tabTopProfit"), icon: TrendingUp },
                { id: "low_rotation", label: t("tabLowRotation"), icon: AlertCircle },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id as TableViewTab)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? "bg-[#15803D] text-white shadow-xs"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Table Search */}
            <div className="relative w-full lg:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalFilter ?? ""}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Filtrar producto o SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-[#FAFAF8] text-xs focus:bg-white focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-[#E7E5E0] bg-[#FAFAF8] text-[11px] font-bold uppercase tracking-wider text-stone-500"
                >
                  {headerGroup.headers.map((header) => {
                    const isNumeric = header.id !== "name";
                    return (
                      <th
                        key={header.id}
                        className={`py-3.5 px-4 select-none ${
                          isNumeric ? "text-right" : "text-left"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={`inline-flex items-center gap-1 hover:text-[#15803D] transition-colors ${
                            isNumeric ? "justify-end" : ""
                          }`}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <ArrowUpDown className="w-3 h-3 opacity-60" />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-stone-100 text-xs">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-10 text-center text-stone-500"
                  >
                    No hay productos que coincidan con este criterio en el período.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FAFAF8]/90 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const isNumeric = cell.column.id !== "name";
                      return (
                        <td
                          key={cell.id}
                          className={`py-3 px-4 whitespace-nowrap ${
                            isNumeric ? "text-right" : "text-left"
                          }`}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>

            {/* Totals Footer */}
            {table.getFilteredRowModel().rows.length > 0 ? (
              <tfoot>
                <tr className="border-t-2 border-[#E7E5E0] bg-[#FAFAF8] text-xs font-extrabold text-[#1C1917]">
                  <td className="py-3.5 px-4">
                    TOTAL ({table.getFilteredRowModel().rows.length} productos)
                  </td>
                  <td className="py-3.5 px-4 text-right font-money">
                    {formatNumber(totals.units)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money">
                    {formatCOP(totals.revenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money text-stone-600">
                    {formatCOP(totals.cost)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money text-[#15803D]">
                    {formatCOP(totals.profit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money text-[#15803D]">
                    {formatPercent(totals.margin)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money text-stone-500">
                    100%
                  </td>
                  <td className="py-3.5 px-4 text-right text-stone-400">—</td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>

        {/* Pagination */}
        {table.getPageCount() > 1 ? (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#E7E5E0] bg-white text-xs text-stone-600">
            <span>
              Página{" "}
              <strong className="font-money">
                {table.getState().pagination.pageIndex + 1}
              </strong>{" "}
              de <strong className="font-money">{table.getPageCount()}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Category Performance Table */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E7E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#1C1917]">
              {t("categoryPerfTableTitle")}
            </h2>
            <p className="text-xs text-stone-500">
              {t("categoryPerfTableSub")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCategoriesCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#FAFAF8] border border-[#E7E5E0] text-stone-700 hover:bg-stone-100 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            {t("exportCatCsv")}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E7E5E0] bg-[#FAFAF8] text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <th className="py-3.5 px-4">Categoría</th>
                <th className="py-3.5 px-4 text-right">Productos</th>
                <th className="py-3.5 px-4 text-right">Und. Vendidas</th>
                <th className="py-3.5 px-4 text-right">Ingresos</th>
                <th className="py-3.5 px-4 text-right">Ganancia Neta</th>
                <th className="py-3.5 px-4 text-right">Margen %</th>
                <th className="py-3.5 px-4 text-right">Participación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {categories.map((cat) => (
                <tr key={cat.categoryId} className="hover:bg-[#FAFAF8]/80">
                  <td className="py-3.5 px-4 font-bold text-[#1C1917]">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-money text-stone-600">
                    {cat.productCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money font-bold text-[#1C1917]">
                    {formatNumber(cat.unitsSold)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money font-bold text-[#1C1917]">
                    {formatCOP(cat.revenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money font-extrabold text-[#15803D]">
                    {formatCOP(cat.profit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-money font-semibold text-stone-700">
                    {formatPercent(cat.marginPercent)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2 justify-end min-w-[110px]">
                      <div className="w-16 h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, cat.revenueShare)}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                      <span className="font-money font-bold text-stone-700 w-10 text-right">
                        {formatPercent(cat.revenueShare)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

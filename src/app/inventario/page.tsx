"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Download,
  Edit3,
  Trash2,
  PackagePlus,
  LayoutGrid,
  List,
  AlertTriangle,
  Boxes,
  Wallet,
  TrendingUp,
} from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/lib/types";
import {
  calculateMarginPercent,
  downloadCSV,
  formatCOP,
  formatNumber,
  formatPercent,
  getStockStatus,
} from "@/lib/formatters";
import { ProductFormModal } from "@/components/inventory/ProductFormModal";
import { StockAdjustModal } from "@/components/inventory/StockAdjustModal";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

function InventoryContent() {
  const { t } = useAppPreferences();
  const searchParams = useSearchParams();
  const initialStock = searchParams.get("stock") || "all";

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState(initialStock);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductDTO | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
      ]);
      const [prodData, catData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
      ]);
      setProducts(Array.isArray(prodData) ? prodData : []);
      setCategories(Array.isArray(catData) ? catData : []);
    } catch (err) {
      console.error("Error cargando inventario:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === "all" || p.categoryId === categoryFilter;
      if (!matchesCat) return false;

      const status = getStockStatus(p.stock, p.minStock);
      if (stockFilter === "low" && status !== "BAJO" && status !== "AGOTADO") return false;
      if (stockFilter === "out" && status !== "AGOTADO") return false;
      if (stockFilter === "ok" && status !== "DISPONIBLE") return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const metrics = useMemo(() => {
    let totalUnits = 0;
    let totalCostVal = 0;
    let totalSaleVal = 0;
    let alertCount = 0;

    for (const p of products) {
      totalUnits += p.stock;
      totalCostVal += p.costPrice * p.stock;
      totalSaleVal += p.salePrice * p.stock;
      if (p.stock <= p.minStock) alertCount += 1;
    }

    return {
      totalSkus: products.length,
      totalUnits,
      totalCostVal,
      totalSaleVal,
      alertCount,
    };
  }, [products]);

  const handleDelete = async (product: ProductDTO) => {
    const confirmed = window.confirm(
      `¿Deseas eliminar o archivar "${product.name}" del catálogo activo?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo eliminar");
      window.dispatchEvent(new Event("pos:data-updated"));
      showToast(data.message || "Producto actualizado");
      fetchInventory();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  const handleExportCSV = () => {
    downloadCSV(
      `inventario-tienda-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "SKU",
        "Producto",
        "Categoría",
        "Unidad",
        "Costo (COP)",
        "Precio Venta (COP)",
        "Margen %",
        "Stock Actual",
        "Stock Mínimo",
        "Estado",
      ],
      filteredProducts.map((p) => [
        p.sku,
        p.name,
        p.category.name,
        p.unit,
        p.costPrice,
        p.salePrice,
        calculateMarginPercent(p.costPrice, p.salePrice).toFixed(1),
        p.stock,
        p.minStock,
        getStockStatus(p.stock, p.minStock),
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
            {t("inventoryTitle")}
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            {t("inventorySubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white border border-[#E7E5E0] text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            {t("exportCsv")}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#15803D] text-white hover:bg-[#166534] shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t("newProduct")}
          </button>
        </div>
      </div>

      {feedback ? (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#15803D]">
          {feedback}
        </div>
      ) : null}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">{t("activeProducts")}</p>
            <p className="font-money text-xl font-bold text-[#1C1917]">
              {metrics.totalSkus}
            </p>
            <p className="text-[11px] text-stone-500 font-money">
              {formatNumber(metrics.totalUnits)} {t("unitsInStore")}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">{t("investedCapital")}</p>
            <p className="font-money text-xl font-bold text-[#1C1917]">
              {formatCOP(metrics.totalCostVal)}
            </p>
            <p className="text-[11px] text-stone-500">{t("purchaseValue")}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">{t("potentialSaleValue")}</p>
            <p className="font-money text-xl font-bold text-[#15803D]">
              {formatCOP(metrics.totalSaleVal)}
            </p>
            <p className="text-[11px] text-emerald-700 font-money">
              {t("estProfit")}: {formatCOP(metrics.totalSaleVal - metrics.totalCostVal)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === "low" ? "all" : "low")}
          className={`text-left bg-white rounded-2xl border p-4 flex items-center gap-4 transition-all ${
            stockFilter === "low"
              ? "border-amber-400 ring-2 ring-amber-200"
              : "border-[#E7E5E0] hover:border-amber-300"
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">{t("restockAlerts")}</p>
            <p className="font-money text-xl font-bold text-amber-700">
              {metrics.alertCount}
            </p>
            <p className="text-[11px] text-amber-700">
              {stockFilter === "low" ? t("filterActiveClickAll") : t("clickFilterLow")}
            </p>
          </div>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchInventoryPlaceholder")}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#FAFAF8] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 bg-white focus:outline-none focus:border-[#15803D]"
            >
              <option value="all">Estado: Todos</option>
              <option value="ok">Disponible</option>
              <option value="low">Stock bajo / Agotado</option>
              <option value="out">Solo agotados</option>
            </select>

            <div className="inline-flex rounded-xl border border-stone-200 p-1 bg-[#FAFAF8]">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-[#15803D] shadow-xs"
                    : "text-stone-500 hover:text-stone-700"
                }`}
                title="Vista tabla"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-white text-[#15803D] shadow-xs"
                    : "text-stone-500 hover:text-stone-700"
                }`}
                title="Vista tarjetas con foto"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              categoryFilter === "all"
                ? "bg-[#15803D] text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            Todas ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                categoryFilter === cat.id
                  ? "bg-[#15803D] text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Product List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-12 text-center text-sm text-stone-500">
          Cargando inventario...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-12 text-center space-y-2">
          <p className="font-bold text-stone-700">No se encontraron productos</p>
          <p className="text-xs text-stone-500">
            Prueba cambiando los filtros o crea un producto nuevo.
          </p>
        </div>
      ) : viewMode === "table" ? (
        <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7E5E0] bg-[#FAFAF8] text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-4">Producto</th>
                  <th className="py-3.5 px-4">Categoría</th>
                  <th className="py-3.5 px-4 text-right">Costo</th>
                  <th className="py-3.5 px-4 text-right">Precio Venta</th>
                  <th className="py-3.5 px-4 text-right">Margen</th>
                  <th className="py-3.5 px-4 text-center">Stock</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredProducts.map((p) => {
                  const status = getStockStatus(p.stock, p.minStock);
                  const margin = calculateMarginPercent(p.costPrice, p.salePrice);

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[#FAFAF8]/80 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#E7E5E0] bg-[#FAFAF8] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#1C1917] leading-tight">
                              {p.name}
                            </p>
                            <p className="text-xs text-stone-500 mt-0.5">
                              <span className="font-money">{p.sku}</span> · {p.unit}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: p.category.color }}
                          />
                          {p.category.name}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-money text-stone-600">
                        {formatCOP(p.costPrice)}
                      </td>

                      <td className="py-3 px-4 text-right font-money font-bold text-[#1C1917]">
                        {formatCOP(p.salePrice)}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="font-money font-semibold text-[#15803D] text-xs">
                          {formatPercent(margin)}
                        </div>
                        <div className="font-money text-[11px] text-stone-400">
                          +{formatCOP(p.salePrice - p.costPrice)}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-money ${
                            status === "AGOTADO"
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : status === "BAJO"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {p.stock}
                          <span className="font-sans text-[10px] font-semibold uppercase">
                            {status === "AGOTADO"
                              ? "Agotado"
                              : status === "BAJO"
                              ? "Bajo"
                              : "OK"}
                          </span>
                        </span>
                        <p className="text-[10px] text-stone-400 mt-0.5">
                          Mín: {p.minStock}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAdjustingProduct(p)}
                            title="Surtir o ajustar stock"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#ECFDF5] text-[#15803D] hover:bg-emerald-100 transition-colors"
                          >
                            <PackagePlus className="w-3.5 h-3.5" />
                            Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(p);
                              setFormOpen(true);
                            }}
                            title="Editar producto"
                            className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            title="Eliminar o archivar"
                            className="p-1.5 rounded-lg text-stone-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((p) => {
            const status = getStockStatus(p.stock, p.minStock);
            const margin = calculateMarginPercent(p.costPrice, p.salePrice);

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                <div className="relative aspect-square bg-[#FAFAF8] overflow-hidden">
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-bold font-money shadow-xs ${
                      status === "AGOTADO"
                        ? "bg-red-600 text-white"
                        : status === "BAJO"
                        ? "bg-amber-500 text-white"
                        : "bg-white/95 text-[#15803D] border border-emerald-200"
                    }`}
                  >
                    Stock: {p.stock}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                    <span className="font-semibold">{p.category.name}</span>
                    <span className="font-money">{p.sku}</span>
                  </div>
                  <h3 className="font-bold text-sm text-[#1C1917] line-clamp-2">
                    {p.name}
                  </h3>
                  <div className="mt-auto pt-2 flex items-baseline justify-between border-t border-stone-100">
                    <div>
                      <p className="text-[11px] text-stone-400">Precio venta</p>
                      <p className="font-money text-lg font-extrabold text-[#15803D]">
                        {formatCOP(p.salePrice)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-stone-400">Margen</p>
                      <p className="font-money text-xs font-bold text-stone-700">
                        {formatPercent(margin)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAdjustingProduct(p)}
                      className="flex-1 py-2 rounded-xl text-xs font-semibold bg-[#ECFDF5] text-[#15803D] hover:bg-emerald-100"
                    >
                      + Surtir stock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(p);
                        setFormOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200"
                    >
                      Editar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <ProductFormModal
        key={editingProduct?.id ?? (formOpen ? "new-open" : "closed")}
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSaved={() => {
          fetchInventory();
          showToast(
            editingProduct
              ? "Producto actualizado correctamente"
              : "Nuevo producto agregado al inventario"
          );
        }}
        categories={categories}
        onCategoryCreated={(newCat) => setCategories((prev) => [...prev, newCat])}
        editingProduct={editingProduct}
      />

      <StockAdjustModal
        key={adjustingProduct?.id ?? "closed"}
        product={adjustingProduct}
        onClose={() => setAdjustingProduct(null)}
        onSaved={() => {
          fetchInventory();
          showToast("Stock actualizado correctamente");
        }}
      />
    </div>
  );
}

export default function InventarioPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-stone-500">
          Cargando inventario...
        </div>
      }
    >
      <InventoryContent />
    </Suspense>
  );
}

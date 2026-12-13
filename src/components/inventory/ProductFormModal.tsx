"use client";

import React, { useState, useRef } from "react";
import { X, Upload, ImageIcon, Loader2, Sparkles, Plus } from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/lib/types";
import { calculateMarginPercent, formatCOP, formatPercent } from "@/lib/formatters";

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  categories: CategoryDTO[];
  onCategoryCreated: (cat: CategoryDTO) => void;
  editingProduct: ProductDTO | null;
}

export function ProductFormModal({
  open,
  onClose,
  onSaved,
  categories,
  onCategoryCreated,
  editingProduct,
}: ProductFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(editingProduct?.name ?? "");
  const [sku, setSku] = useState(editingProduct?.sku ?? "");
  const [description, setDescription] = useState(editingProduct?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    editingProduct?.categoryId ?? categories[0]?.id ?? ""
  );
  const [unit, setUnit] = useState(editingProduct?.unit ?? "unidad");
  const [costPrice, setCostPrice] = useState(
    editingProduct ? String(editingProduct.costPrice) : ""
  );
  const [salePrice, setSalePrice] = useState(
    editingProduct ? String(editingProduct.salePrice) : ""
  );
  const [stock, setStock] = useState(
    editingProduct ? String(editingProduct.stock) : "10"
  );
  const [minStock, setMinStock] = useState(
    editingProduct ? String(editingProduct.minStock) : "5"
  );
  const [imageUrl, setImageUrl] = useState(
    editingProduct?.imageUrl ?? "/products/arroz-500g.jpg"
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [creatingCat, setCreatingCat] = useState(false);

  if (!open) return null;

  const costNum = Number(costPrice) || 0;
  const saleNum = Number(salePrice) || 0;
  const unitProfit = saleNum - costNum;
  const marginPct = calculateMarginPercent(costNum, saleNum);

  const generateSku = () => {
    const selectedCat = categories.find((c) => c.id === categoryId);
    const prefix = (selectedCat?.name ?? "PRD")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase()
      .padEnd(3, "X");
    const randomNum = Math.floor(100 + Math.random() * 900);
    setSku(`${prefix}-${randomNum}`);
  };

  const handleImageUpload = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error subiendo la imagen");
      }
      setImageUrl(data.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim(), color: "#15803D" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear la categoría");
      onCategoryCreated(data);
      setCategoryId(data.id);
      setNewCatName("");
      setShowNewCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creando categoría");
    } finally {
      setCreatingCat(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !sku.trim() || !categoryId) {
      setError("Completa el nombre, código SKU y categoría.");
      return;
    }

    if (saleNum <= 0) {
      setError("El precio de venta debe ser mayor a $0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        description: description.trim() || null,
        categoryId,
        unit: unit.trim() || "unidad",
        costPrice: Math.round(costNum),
        salePrice: Math.round(saleNum),
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        minStock: Math.max(0, Math.round(Number(minStock) || 0)),
        imageUrl: imageUrl.trim() || "/products/arroz-500g.jpg",
      };

      const url = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el producto");
      }

      window.dispatchEvent(new Event("pos:data-updated"));
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8]">
          <div>
            <h2 className="text-lg font-bold text-[#1C1917]">
              {editingProduct ? "Editar Producto" : "Nuevo Producto"}
            </h2>
            <p className="text-xs text-stone-500">
              Agrega la foto, precios en COP y alertas de stock para tu tienda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-200/70 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error ? (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          ) : null}

          {/* Image Upload & Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-4 items-center p-4 rounded-xl bg-[#FAFAF8] border border-[#E7E5E0]">
            <div className="relative w-32 h-32 mx-auto sm:mx-0 rounded-xl overflow-hidden bg-white border border-[#E7E5E0] flex items-center justify-center">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={name || "Vista previa"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-8 h-8 text-stone-300" />
              )}
              {uploading ? (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-[#15803D] animate-spin" />
                </div>
              ) : null}
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-[#1C1917]">
                Foto del producto
              </p>
              <p className="text-xs text-stone-500">
                Sube una foto real (JPG, PNG o WEBP, máx. 5 MB) para reconocerlo al instante en la caja.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f);
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#15803D] text-white hover:bg-[#166534] transition-colors disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Subiendo..." : "Subir foto desde equipo"}
                </button>
              </div>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="O pega ruta / URL de imagen"
                className="w-full text-xs px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              />
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nombre del producto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Leche Entera Bolsa 1L"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Código SKU / Barras *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  placeholder="Ej: LAC-004"
                  className="font-money flex-1 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                />
                <button
                  type="button"
                  onClick={generateSku}
                  title="Generar código automático"
                  className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-stone-700 flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Categoría *
              </label>
              <div className="flex gap-2">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  title="Nueva categoría"
                  className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {showNewCat ? (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nombre de categoría..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={creatingCat}
                    onClick={handleCreateCategory}
                    className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold"
                  >
                    {creatingCat ? "..." : "Crear"}
                  </button>
                </div>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Presentación / Unidad
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Ej: bolsa 500g, botella 1L, unidad"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Descripción corta (opcional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalle rápido del producto"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Costo compra (COP) *
              </label>
              <input
                type="number"
                min={0}
                step={50}
                required
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="2000"
                className="font-money w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Precio venta (COP) *
              </label>
              <input
                type="number"
                min={1}
                step={50}
                required
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="2800"
                className="font-money w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Stock actual
              </label>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="font-money w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Stock mínimo alerta
              </label>
              <input
                type="number"
                min={0}
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="font-money w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>
          </div>

          {/* Live Margin Preview */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#ECFDF5] border border-emerald-200/80 text-xs">
            <span className="font-semibold text-emerald-900">
              Rentabilidad estimada por unidad:
            </span>
            <div className="flex items-center gap-4">
              <span className="text-emerald-800">
                Ganancia:{" "}
                <strong
                  className={`font-money text-sm ${
                    unitProfit < 0 ? "text-red-600" : "text-[#15803D]"
                  }`}
                >
                  {formatCOP(unitProfit)}
                </strong>
              </span>
              <span className="text-emerald-800">
                Margen:{" "}
                <strong
                  className={`font-money text-sm ${
                    marginPct < 10 ? "text-amber-700" : "text-[#15803D]"
                  }`}
                >
                  {formatPercent(marginPct)}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#15803D] text-white hover:bg-[#166534] transition-colors shadow-sm disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {editingProduct ? "Guardar cambios" : "Crear producto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

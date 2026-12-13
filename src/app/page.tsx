"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Package,
  Sparkles,
  Tag,
} from "lucide-react";
import type { CategoryDTO, ProductDTO, SaleDTO } from "@/lib/types";
import { formatCOP, type PaymentMethodValue } from "@/lib/formatters";
import { CheckoutModal } from "@/components/pos/CheckoutModal";
import { ReceiptModal } from "@/components/pos/ReceiptModal";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

interface CartItem {
  product: ProductDTO;
  quantity: number;
}

export default function PosPage() {
  const { t } = useAppPreferences();
  const searchRef = useRef<HTMLInputElement | null>(null);

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleDTO | null>(null);
  const [todaySummary, setTodaySummary] = useState({ count: 0, total: 0 });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [prodRes, catRes, salesRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
        fetch("/api/sales?range=today&status=COMPLETADA"),
      ]);
      const [prodData, catData, salesData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        salesRes.json(),
      ]);
      setProducts(Array.isArray(prodData) ? prodData : []);
      setCategories(Array.isArray(catData) ? catData : []);
      if (Array.isArray(salesData)) {
        const total = salesData.reduce(
          (acc: number, s: SaleDTO) => acc + (s.total || 0),
          0
        );
        setTodaySummary({ count: salesData.length, total });
      }
    } catch (err) {
      console.error("Error cargando POS:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keyboard shortcut "/" focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const addToCart = useCallback(
    (product: ProductDTO) => {
      if (product.stock <= 0) {
        showToast(`"${product.name}" está agotado`);
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          if (existing.quantity >= product.stock) {
            showToast(`Solo hay ${product.stock} unidades disponibles de ${product.name}`);
            return prev;
          }
          return prev.map((i) =>
            i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [...prev, { product, quantity: 1 }];
      });
    },
    [showToast]
  );

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.product.stock) {
            showToast(`Stock máximo alcanzado (${item.product.stock})`);
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput("");
  };

  const { subtotal, discount, total, estimatedProfit, totalItems } = useMemo(() => {
    let sub = 0;
    let cost = 0;
    let units = 0;
    for (const item of cart) {
      sub += item.product.salePrice * item.quantity;
      cost += item.product.costPrice * item.quantity;
      units += item.quantity;
    }
    const rawDisc = Math.max(0, Math.round(Number(discountInput) || 0));
    const safeDisc = Math.min(rawDisc, sub);
    const finalTotal = sub - safeDisc;
    return {
      subtotal: sub,
      discount: safeDisc,
      total: finalTotal,
      estimatedProfit: finalTotal - cost,
      totalItems: units,
    };
  }, [cart, discountInput]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search.trim()) {
      const exactSku = products.find(
        (p) => p.sku.toLowerCase() === search.trim().toLowerCase()
      );
      if (exactSku) {
        addToCart(exactSku);
        setSearch("");
      } else if (filteredProducts.length === 1) {
        addToCart(filteredProducts[0]);
        setSearch("");
      }
    }
  };

  const handleConfirmSale = async (payload: {
    paymentMethod: PaymentMethodValue;
    amountPaid: number;
    customerName: string;
    notes: string;
  }) => {
    const res = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((c) => ({
          productId: c.product.id,
          quantity: c.quantity,
        })),
        discount,
        paymentMethod: payload.paymentMethod,
        amountPaid: payload.amountPaid,
        customerName: payload.customerName || null,
        notes: payload.notes || null,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "No se pudo registrar la venta");
    }

    setCheckoutOpen(false);
    clearCart();
    setCompletedSale(data);
    window.dispatchEvent(new Event("pos:data-updated"));
    await loadData();
  };

  return (
    <div className="space-y-4">
      {/* Compact Top Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E7E5E0] px-4 py-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1C1917]">
            {t("posTitle")}
          </h1>
          <p className="text-xs text-stone-500">
            {t("posSubtitle")}{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 font-money text-[10px]">
              /
            </kbd>{" "}
            {t("posSubtitleEnd")}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] font-medium text-stone-500">{t("todaySales")}</p>
            <p className="font-money text-base font-extrabold text-[#15803D]">
              {formatCOP(todaySummary.total)}
              <span className="ml-1.5 text-xs font-semibold text-stone-500">
                ({todaySummary.count})
              </span>
            </p>
          </div>
          <Link
            href="/inventario"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#FAFAF8] border border-[#E7E5E0] text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <Package className="w-3.5 h-3.5 text-[#15803D]" />
            {t("manageInventory")}
          </Link>
        </div>
      </div>

      {toast ? (
        <div className="fixed top-20 right-6 z-40 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold shadow-lg">
          {toast}
        </div>
      ) : null}

      {/* Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_390px] gap-5 items-start">
        {/* Left: Product Catalog Grid */}
        <section className="space-y-4 min-w-0">
          {/* Search + Categories */}
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-3.5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={t("searchProductsPlaceholder")}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#FAFAF8] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  categoryFilter === "all"
                    ? "bg-[#15803D] text-white shadow-xs"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {t("all")} ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    categoryFilter === cat.id
                      ? "bg-[#15803D] text-white shadow-xs"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor:
                        categoryFilter === cat.id ? "#FFFFFF" : cat.color,
                    }}
                  />
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-3.5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#E7E5E0] p-3 animate-pulse space-y-3"
                >
                  <div className="aspect-square rounded-xl bg-stone-100" />
                  <div className="h-4 bg-stone-100 rounded w-3/4" />
                  <div className="h-5 bg-stone-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-12 text-center space-y-2">
              <p className="font-bold text-stone-700">
                No encontramos productos con esa búsqueda
              </p>
              <p className="text-xs text-stone-500">
                Limpia el buscador o agrégalo en el módulo de Inventario.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-3.5">
              {filteredProducts.map((product) => {
                const inCartQty = cartQtyMap.get(product.id) ?? 0;
                const remainingStock = Math.max(0, product.stock - inCartQty);
                const isOut = product.stock <= 0;
                const isLow = !isOut && product.stock <= product.minStock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => addToCart(product)}
                    className={`group text-left bg-white rounded-2xl border overflow-hidden flex flex-col transition-all duration-150 focus:outline-none ${
                      isOut
                        ? "opacity-60 cursor-not-allowed border-stone-200"
                        : inCartQty > 0
                        ? "border-[#15803D] ring-2 ring-[#15803D]/20 shadow-sm hover:-translate-y-0.5"
                        : "border-[#E7E5E0] hover:border-[#15803D]/60 hover:shadow-md hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="relative aspect-square w-full bg-[#FAFAF8] overflow-hidden">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />

                      {/* In-cart pill */}
                      {inCartQty > 0 ? (
                        <span className="font-money absolute top-2 left-2 px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#15803D] text-white shadow-sm">
                          x{inCartQty}
                        </span>
                      ) : null}

                      {/* Stock pill */}
                      <span
                        className={`font-money absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${
                          isOut
                            ? "bg-red-600 text-white"
                            : isLow
                            ? "bg-amber-500 text-white"
                            : "bg-white/95 text-stone-700 border border-stone-200/80"
                        }`}
                      >
                        {isOut ? t("outOfStock") : `${remainingStock} ${t("availableShort")}`}
                      </span>
                    </div>

                    <div className="p-3 flex-1 flex flex-col gap-1.5 w-full">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 truncate">
                        {product.category.name}
                      </span>
                      <h3 className="font-bold text-[13px] leading-snug text-[#1C1917] line-clamp-2 min-h-[2.3em]">
                        {product.name}
                      </h3>
                      <div className="mt-auto pt-1.5 flex items-end justify-between gap-2">
                        <div>
                          <p className="font-money text-base font-extrabold text-[#15803D] leading-none">
                            {formatCOP(product.salePrice)}
                          </p>
                          <p className="text-[11px] text-stone-400 mt-1 truncate">
                            {product.unit}
                          </p>
                        </div>
                        {!isOut ? (
                          <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] text-[#15803D] group-hover:bg-[#15803D] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Plus className="w-4 h-4" />
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Sticky Cash Register Cart */}
        <aside className="xl:sticky xl:top-20 bg-white rounded-2xl border border-[#E7E5E0] shadow-sm flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7E5E0] bg-[#FAFAF8] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-extrabold text-sm text-[#1C1917]">
                  {t("currentRegister")}
                </h2>
                <p className="text-[11px] text-stone-500 font-money">
                  {totalItems} {totalItems === 1 ? t("productSingle") : t("productPlural")}
                </p>
              </div>
            </div>

            {cart.length > 0 ? (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-stone-500 hover:text-red-600 transition-colors"
              >
                {t("clearCart")}
              </button>
            ) : null}
          </div>

          {/* Cart Items */}
          <div className="p-4 space-y-2.5 max-h-[380px] xl:max-h-[calc(100vh-390px)] overflow-y-auto">
            {cart.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center">
                  <Receipt className="w-6 h-6" />
                </div>
                <p className="font-bold text-sm text-stone-700">{t("emptyCartTitle")}</p>
                <p className="text-xs text-stone-500 max-w-[220px] mx-auto">
                  {t("emptyCartDesc")}
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAF8] border border-[#E7E5E0]"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="w-12 h-12 rounded-lg object-cover border border-stone-200 bg-white shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-xs text-[#1C1917] truncate">
                      {item.product.name}
                    </p>
                    <p className="font-money text-[11px] text-stone-500">
                      {formatCOP(item.product.salePrice)} c/u
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <div className="inline-flex items-center gap-1 bg-white border border-stone-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.product.id, -1)}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-stone-600 hover:bg-stone-100"
                          aria-label="Restar"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-money text-xs font-bold px-2 min-w-[24px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.product.id, 1)}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-stone-600 hover:bg-stone-100"
                          aria-label="Sumar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-money text-xs font-extrabold text-[#1C1917]">
                          {formatCOP(item.product.salePrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-stone-400 hover:text-red-600 p-1"
                          aria-label="Quitar producto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Discount & Totals */}
          <div className="p-4 border-t border-[#E7E5E0] bg-white space-y-3">
            {cart.length > 0 ? (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="Descuento (COP)"
                    className="font-money w-full pl-8 pr-3 py-2 rounded-xl border border-stone-200 bg-[#FAFAF8] text-xs focus:bg-white focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                {discount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setDiscountInput("")}
                    className="text-xs font-semibold text-stone-500 hover:text-stone-700 px-2"
                  >
                    Quitar
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-500">
                <span>{t("subtotal")}</span>
                <span className="font-money font-semibold text-stone-700">
                  {formatCOP(subtotal)}
                </span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-amber-700">
                  <span>{t("discountApplied")}</span>
                  <span className="font-money font-semibold">
                    -{formatCOP(discount)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between pt-2 border-t border-stone-200">
                <span className="text-sm font-extrabold text-[#1C1917]">
                  {t("totalToCharge")}
                </span>
                <span className="font-money text-2xl font-extrabold text-[#15803D]">
                  {formatCOP(total)}
                </span>
              </div>

              {cart.length > 0 ? (
                <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-[#ECFDF5] px-2.5 py-1.5 rounded-lg">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Sparkles className="w-3 h-3" />
                    {t("estimatedProfit")}
                  </span>
                  <span className="font-money font-bold">
                    {formatCOP(estimatedProfit)}
                  </span>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="w-full py-3.5 px-4 rounded-xl text-sm font-extrabold bg-[#15803D] text-white hover:bg-[#166534] shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {cart.length === 0
                ? t("addProductsToCharge")
                : `${t("chargeAmount")} ${formatCOP(total)}`}
            </button>
          </div>
        </aside>
      </div>

      {/* Checkout Modal */}
      <CheckoutModal
        key={checkoutOpen ? `open-${total}` : "closed"}
        open={checkoutOpen}
        total={total}
        subtotal={subtotal}
        discount={discount}
        itemCount={totalItems}
        onClose={() => setCheckoutOpen(false)}
        onConfirm={handleConfirmSale}
      />

      {/* Receipt Modal after sale */}
      <ReceiptModal
        sale={completedSale}
        onClose={() => setCompletedSale(null)}
        justCompleted
      />
    </div>
  );
}

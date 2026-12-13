"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Store,
  ShoppingCart,
  Boxes,
  ReceiptText,
  BarChart3,
  Menu,
  X,
  AlertTriangle,
  Sun,
  Moon,
  Globe,
  Settings,
  Shield,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";
import type { TranslationKey } from "@/lib/i18n";

const NAV_ITEMS: {
  href: string;
  labelKey: TranslationKey;
  descKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    href: "/",
    labelKey: "navPos",
    descKey: "navPosDesc",
    icon: ShoppingCart,
  },
  {
    href: "/inventario",
    labelKey: "navInventory",
    descKey: "navInventoryDesc",
    icon: Boxes,
  },
  {
    href: "/ventas",
    labelKey: "navSales",
    descKey: "navSalesDesc",
    icon: ReceiptText,
  },
  {
    href: "/rendimiento",
    labelKey: "navPerformance",
    descKey: "navPerformanceDesc",
    icon: BarChart3,
  },
  {
    href: "/configuracion",
    labelKey: "navSettings",
    descKey: "navSettingsDesc",
    icon: Settings,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme, locale, toggleLocale, role, setRole, t } = useAppPreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lowStockAlerts, setLowStockAlerts] = useState(0);
  const [todayLabel, setTodayLabel] = useState("");
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(locale === "en" ? "Invalid PIN" : "PIN incorrecto");
        return;
      }
      setRole(data.role);
      setPinInput("");
      setPinModalOpen(false);
    } catch {
      setPinError("Error");
    }
  };

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date())
    );
  }, [locale]);

  useEffect(() => {
    let active = true;
    const loadAlerts = async () => {
      try {
        const res = await fetch("/api/products");
        if (!res.ok) return;
        const products: { stock: number; minStock: number }[] = await res.json();
        if (!active) return;
        const alerts = products.filter((p) => p.stock <= p.minStock).length;
        setLowStockAlerts(alerts);
      } catch {
        // ignore network hiccup in sidebar badge
      }
    };
    loadAlerts();
    const handler = () => {
      loadAlerts();
    };
    window.addEventListener("pos:data-updated", handler);
    return () => {
      active = false;
      window.removeEventListener("pos:data-updated", handler);
    };
  }, [pathname]);

  const currentNav = NAV_ITEMS.find((n) =>
    n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAF8] text-[#1C1917]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#E7E5E0] z-30">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-[#E7E5E0]">
          <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shadow-sm">
            <Store className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <p className="font-extrabold text-[15px] tracking-tight text-[#1C1917]">
              {t("brandTitle")}
            </p>
            <p className="text-[11px] font-medium text-[#15803D]">
              {t("brandSubtitle")}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-150",
                  isActive
                    ? "bg-[#ECFDF5] text-[#15803D] font-semibold ring-1 ring-[#15803D]/20 shadow-xs"
                    : "text-[#57534E] hover:bg-stone-100/80 hover:text-[#1C1917]"
                )}
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
                    isActive
                      ? "bg-[#15803D] text-white"
                      : "bg-stone-100 text-stone-600 group-hover:bg-white group-hover:text-[#15803D]"
                  )}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm truncate">{t(item.labelKey)}</span>
                    {item.href === "/inventario" && lowStockAlerts > 0 ? (
                      <span
                        className="font-money text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200"
                      >
                        {lowStockAlerts}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-stone-500 font-normal truncate">
                    {t(item.descKey)}
                  </p>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E7E5E0] bg-stone-50/60">
          {lowStockAlerts > 0 ? (
            <Link
              href="/inventario?stock=low"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200/80 hover:bg-amber-100/70 transition-colors"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-snug">
                <p className="font-semibold text-amber-900">
                  {lowStockAlerts}{" "}
                  {lowStockAlerts === 1 ? t("lowStockSingle") : t("lowStockPlural")}
                </p>
                <p className="text-amber-700 mt-0.5">{t("lowStockHint")}</p>
              </div>
            </Link>
          ) : (
            <div className="flex items-center gap-2.5 px-2 py-1 text-xs text-stone-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t("localModeActive")}</span>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-white shadow-xl flex flex-col z-10">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#E7E5E0]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center">
                  <Store className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-sm">{t("brandTitle")}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium",
                      isActive
                        ? "bg-[#ECFDF5] text-[#15803D] font-semibold"
                        : "text-stone-600 hover:bg-stone-100"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="flex-1">{t(item.labelKey)}</span>
                    {item.href === "/inventario" && lowStockAlerts > 0 ? (
                      <span className="font-money text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {lowStockAlerts}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main content area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-[#E7E5E0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-stone-700 hover:bg-stone-100"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-sm">{t("brandTitle")}</span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm text-stone-600 capitalize">
              <span className="font-semibold text-[#1C1917]">
                {currentNav ? t(currentNav.labelKey) : t("brandTitle")}
              </span>
              {todayLabel ? (
                <>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-500 text-xs">{todayLabel}</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Role / PIN Button */}
            <button
              type="button"
              onClick={() => {
                if (role === "OWNER") {
                  setRole("CASHIER");
                } else {
                  setPinError(null);
                  setPinInput("");
                  setPinModalOpen(true);
                }
              }}
              data-testid="role-toggle"
              title={
                role === "OWNER"
                  ? locale === "en"
                    ? "Switch to Cashier mode"
                    : "Cambiar a modo Cajero"
                  : locale === "en"
                  ? "Unlock Owner mode with PIN"
                  : "Desbloquear modo Dueño con PIN"
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                role === "OWNER"
                  ? "border-emerald-200 bg-[#ECFDF5] text-[#15803D]"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {role === "OWNER" ? (
                <Shield className="w-3.5 h-3.5" />
              ) : (
                <UserCheck className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {role === "OWNER" ? t("roleOwner") : t("roleCashier")}
              </span>
            </button>

            {/* Language Toggle ES / EN */}
            <button
              type="button"
              onClick={toggleLocale}
              data-testid="locale-toggle"
              title={locale === "es" ? "Switch to English" : "Cambiar a Español"}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-[#E7E5E0] bg-[#FAFAF8] text-stone-700 hover:border-[#15803D] transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#15803D]" />
              <span className="font-money uppercase">{locale === "es" ? "ES" : "EN"}</span>
            </button>

            {/* Theme Toggle Light / Dark */}
            <button
              type="button"
              onClick={toggleTheme}
              data-testid="theme-toggle"
              title={theme === "light" ? t("darkMode") : t("lightMode")}
              aria-label={theme === "light" ? t("darkMode") : t("lightMode")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-[#E7E5E0] bg-[#FAFAF8] text-stone-700 hover:border-[#15803D] transition-colors"
            >
              {theme === "light" ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-stone-600" />
                  <span className="hidden sm:inline">{t("darkMode")}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">{t("lightMode")}</span>
                </>
              )}
            </button>

            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#15803D] border border-emerald-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
              {t("registerOpen")}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        {/* Bottom mobile navigation bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#E7E5E0] grid grid-cols-5 z-30">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center py-2 text-[11px] font-medium gap-0.5",
                  isActive ? "text-[#15803D] font-semibold" : "text-stone-500"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full px-1">
                  {t(item.labelKey).split(" ")[0]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* PIN Modal to switch back to Owner */}
      {pinModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl w-full max-w-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E7E5E0] bg-[#FAFAF8]">
              <h3 className="font-bold text-sm text-[#1C1917]">
                {locale === "en" ? "Enter Owner PIN" : "Ingresar PIN de Dueño"}
              </h3>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1 rounded-lg text-stone-500 hover:bg-stone-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePinSubmit} className="p-5 space-y-3">
              <p className="text-xs text-stone-500">
                {locale === "en"
                  ? "Default Owner PIN: 1234"
                  : "PIN de Dueño por defecto: 1234"}
              </p>
              {pinError ? (
                <p className="text-xs font-bold text-red-600">{pinError}</p>
              ) : null}
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="font-money w-full text-center tracking-[0.4em] text-xl font-bold px-3 py-2.5 rounded-xl border border-stone-300"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100"
                >
                  {locale === "en" ? "Cancel" : "Cancelar"}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#15803D] text-white hover:bg-[#166534]"
                >
                  {locale === "en" ? "Unlock" : "Desbloquear"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

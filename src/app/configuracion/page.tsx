"use client";

import React, { useState, useEffect } from "react";
import {
  Store,
  Save,
  Download,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export default function ConfiguracionPage() {
  const { locale, role } = useAppPreferences();
  const isEn = locale === "en";

  const [storeName, setStoreName] = useState("LA TIENDITA POS");
  const [subtitle, setSubtitle] = useState("Tienda de Barrio · Mercado Fresco");
  const [taxId, setTaxId] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [receiptFooter, setReceiptFooter] = useState("");

  const [ownerPin, setOwnerPin] = useState("");
  const [cashierPin, setCashierPin] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = await res.json();
          setStoreName(data.storeName || "LA TIENDITA POS");
          setSubtitle(data.subtitle || "");
          setTaxId(data.taxId || "");
          setAddress(data.address || "");
          setPhone(data.phone || "");
          setReceiptFooter(data.receiptFooter || "");
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (role === "CASHIER") {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E7E5E0] p-8 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-extrabold text-[#1C1917]">
          {isEn ? "Owner Access Required" : "Acceso exclusivo del Dueño"}
        </h1>
        <p className="text-sm text-stone-500">
          {isEn
            ? "Switch to Owner mode from the top bar using your PIN (default: 1234) to edit store settings or download backups."
            : "Cambia a modo Dueño desde la barra superior con tu PIN (por defecto: 1234) para editar la configuración o descargar respaldos."}
        </p>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const payload: Record<string, string> = {
        storeName,
        subtitle,
        taxId,
        address,
        phone,
        receiptFooter,
      };
      if (ownerPin.trim()) payload.ownerPin = ownerPin.trim();
      if (cashierPin.trim()) payload.cashierPin = cashierPin.trim();

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");

      setOwnerPin("");
      setCashierPin("");
      setFeedback(
        isEn
          ? "Store settings saved successfully."
          : "Configuración guardada correctamente."
      );
      window.dispatchEvent(new Event("pos:settings-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
          {isEn ? "Store Settings & Backup" : "Configuración y Respaldo"}
        </h1>
        <p className="text-sm text-stone-500 mt-0.5">
          {isEn
            ? "Customize your printed receipt details, manage Owner/Cashier PINs, and back up your SQLite database."
            : "Personaliza los datos del recibo impreso, gestiona los PIN de Dueño/Cajero y respalda tu base de datos SQLite."}
        </p>
      </div>

      {feedback ? (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="w-4 h-4" />
          {feedback}
        </div>
      ) : null}

      {error ? (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="p-10 bg-white rounded-2xl border border-[#E7E5E0] text-center text-sm text-stone-500">
          {isEn ? "Loading settings..." : "Cargando configuración..."}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Store & Receipt Info */}
          <section className="bg-white rounded-2xl border border-[#E7E5E0] p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E7E5E0]">
              <Store className="w-5 h-5 text-[#15803D]" />
              <h2 className="font-extrabold text-base text-[#1C1917]">
                {isEn ? "Business & Receipt Details" : "Datos del Negocio y Recibo"}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Store Name" : "Nombre de la Tienda"}
                </label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Tagline / Subtitle" : "Subtítulo / Lema"}
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Tax ID / NIT (optional)" : "NIT / RUT (opcional)"}
                </label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="900.123.456-7"
                  className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Phone / WhatsApp" : "Teléfono / WhatsApp"}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Address" : "Dirección"}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "Receipt Footer Message" : "Mensaje al pie del recibo"}
                </label>
                <input
                  type="text"
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Security PINs */}
          <section className="bg-white rounded-2xl border border-[#E7E5E0] p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E7E5E0]">
              <ShieldCheck className="w-5 h-5 text-[#15803D]" />
              <div>
                <h2 className="font-extrabold text-base text-[#1C1917]">
                  {isEn ? "Access PINs (Owner vs. Cashier)" : "PIN de Acceso (Dueño vs. Cajero)"}
                </h2>
                <p className="text-xs text-stone-500">
                  {isEn
                    ? "Leave blank to keep current PINs. Defaults: Owner 1234, Cashier 0000."
                    : "Déjalos vacíos para mantener los actuales. Por defecto: Dueño 1234, Cajero 0000."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "New Owner PIN (4-6 digits)" : "Nuevo PIN Dueño (4-6 dígitos)"}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={ownerPin}
                  onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isEn ? "New Cashier PIN (4-6 digits)" : "Nuevo PIN Cajero (4-6 dígitos)"}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={cashierPin}
                  onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="font-money w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-[#15803D] text-white hover:bg-[#166534] shadow-sm disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEn ? "Save Changes" : "Guardar Cambios"}
            </button>
          </div>
        </form>
      )}

      {/* Database Backup */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-base text-[#1C1917]">
            {isEn ? "Database Backup (SQLite)" : "Copia de Seguridad (SQLite)"}
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            {isEn
              ? "Download a full copy of your local database (products, sales, inventory, and credit tabs)."
              : "Descarga una copia completa de tu base de datos local (productos, ventas, inventario y fiados)."}
          </p>
        </div>
        <a
          href="/api/backup"
          download
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#ECFDF5] text-[#15803D] border border-emerald-200 hover:bg-emerald-100 transition-colors shrink-0"
        >
          <Download className="w-4 h-4" />
          {isEn ? "Download Backup (.db)" : "Descargar Respaldo (.db)"}
        </a>
      </section>
    </div>
  );
}

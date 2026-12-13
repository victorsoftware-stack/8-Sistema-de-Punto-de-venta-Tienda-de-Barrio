const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

export function formatCOP(value: number): string {
  return copFormatter.format(Math.round(value || 0));
}

export function formatNumber(value: number): string {
  return numberFormatter.format(Math.round(value || 0));
}

export function formatPercent(value: number): string {
  return `${(value || 0).toFixed(1)}%`;
}

export function formatDateTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function formatTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export type StockStatus = "AGOTADO" | "BAJO" | "DISPONIBLE";

export function getStockStatus(stock: number, minStock: number): StockStatus {
  if (stock <= 0) return "AGOTADO";
  if (stock <= minStock) return "BAJO";
  return "DISPONIBLE";
}

export function calculateMarginPercent(costPrice: number, salePrice: number): number {
  if (salePrice <= 0) return 0;
  return ((salePrice - costPrice) / salePrice) * 100;
}

export const PAYMENT_METHODS = [
  { value: "EFECTIVO", label: "Efectivo", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  { value: "NEQUI", label: "Nequi", badgeClass: "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200" },
  { value: "DAVIPLATA", label: "Daviplata", badgeClass: "bg-rose-50 text-rose-800 border-rose-200" },
  { value: "TARJETA", label: "Tarjeta", badgeClass: "bg-sky-50 text-sky-800 border-sky-200" },
  { value: "FIADO", label: "Fiado", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
] as const;

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]["value"];

const paymentMethodMap = new Map<string, (typeof PAYMENT_METHODS)[number]>(
  PAYMENT_METHODS.map((m) => [m.value, m])
);

export function getPaymentMethodInfo(method: string) {
  return (
    paymentMethodMap.get(method) ?? {
      value: method,
      label: method,
      badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
    }
  );
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (cell: string | number) => {
    let str = String(cell ?? "");
    // OWASP A03: Mitigate CSV Formula Injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

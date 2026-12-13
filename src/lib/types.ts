export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  color: string;
  icon: string;
  _count?: {
    products: number;
  };
}

export interface ProductDTO {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  imageUrl: string;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  unit: string;
  active: boolean;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
    color: string;
    icon: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SaleItemDTO {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  lineTotal: number;
  lineProfit: number;
  product?: {
    imageUrl: string;
    sku: string;
    unit: string;
  };
}

export interface CreditPaymentDTO {
  id: string;
  saleId: string;
  amount: number;
  paymentMethod: string;
  notes: string | null;
  createdAt: string;
}

export interface StoreSettingsDTO {
  storeName: string;
  subtitle: string;
  taxId: string;
  address: string;
  phone: string;
  receiptFooter: string;
}

export interface SaleDTO {
  id: string;
  receiptNumber: string;
  subtotal: number;
  discount: number;
  total: number;
  totalCost: number;
  profit: number;
  amountPaid: number;
  changeAmount: number;
  paymentMethod: string;
  customerName: string | null;
  notes: string | null;
  status: "COMPLETADA" | "ANULADA" | string;
  createdAt: string;
  items: SaleItemDTO[];
  creditPayments?: CreditPaymentDTO[];
}

export interface ProductPerformanceRow {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  categoryName: string;
  categoryColor: string;
  unit: string;
  stock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  unitsSold: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPercent: number;
  revenueShare: number;
}

export interface CategoryPerformanceRow {
  categoryId: string;
  name: string;
  color: string;
  productCount: number;
  unitsSold: number;
  revenue: number;
  profit: number;
  marginPercent: number;
  revenueShare: number;
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  revenue: number;
  profit: number;
  salesCount: number;
  unitsSold: number;
}

export interface PaymentSummaryRow {
  paymentMethod: string;
  count: number;
  total: number;
  share: number;
}

export interface AnalyticsSummary {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  averageMargin: number;
  salesCount: number;
  averageTicket: number;
  totalUnitsSold: number;
  inventoryValueCost: number;
  inventoryValueSale: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalProducts: number;
}

export interface AnalyticsResponse {
  range: string;
  summary: AnalyticsSummary;
  dailyTrend: DailyTrendPoint[];
  productPerformance: ProductPerformanceRow[];
  categoryPerformance: CategoryPerformanceRow[];
  paymentSummary: PaymentSummaryRow[];
}

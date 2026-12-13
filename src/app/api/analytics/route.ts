import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type {
  AnalyticsResponse,
  CategoryPerformanceRow,
  DailyTrendPoint,
  PaymentSummaryRow,
  ProductPerformanceRow,
} from "@/lib/types";

function getDateRange(range: string): { startDate: Date | null; daysWindow: number } {
  const now = new Date();
  if (range === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { startDate: start, daysWindow: 1 };
  }
  if (range === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { startDate: start, daysWindow: 7 };
  }
  if (range === "30d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return { startDate: start, daysWindow: 30 };
  }
  return { startDate: null, daysWindow: 14 };
}

function toLocalDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") ?? "30d";
    const { startDate, daysWindow } = getDateRange(range);

    const [products, categories, sales] = await Promise.all([
      prisma.product.findMany({
        where: { active: true },
        include: { category: true },
        orderBy: { name: "asc" },
      }),
      prisma.category.findMany({ orderBy: { name: "asc" } }),
      prisma.sale.findMany({
        where: {
          status: "COMPLETADA",
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
        },
        include: {
          items: true,
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // 1. Resumen general e inventario
    let totalRevenue = 0;
    let totalCost = 0;
    let totalProfit = 0;
    let totalUnitsSold = 0;

    // 2. Mapas de agregación por producto, categoría, fecha y método de pago
    const productStats = new Map<
      string,
      { unitsSold: number; revenue: number; cost: number; profit: number }
    >();
    const paymentStats = new Map<string, { count: number; total: number }>();
    const dailyMap = new Map<
      string,
      { revenue: number; profit: number; salesCount: number; unitsSold: number }
    >();

    // Prellenar fechas continuas para gráfica de tendencia
    const now = new Date();
    const chartDays = range === "today" ? 1 : range === "7d" ? 7 : range === "30d" ? 14 : daysWindow;
    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = toLocalDateKey(d);
      dailyMap.set(key, { revenue: 0, profit: 0, salesCount: 0, unitsSold: 0 });
    }

    for (const sale of sales) {
      totalRevenue += sale.total;
      totalCost += sale.totalCost;
      totalProfit += sale.profit;

      const pStat = paymentStats.get(sale.paymentMethod) ?? { count: 0, total: 0 };
      pStat.count += 1;
      pStat.total += sale.total;
      paymentStats.set(sale.paymentMethod, pStat);

      const dateKey = toLocalDateKey(sale.createdAt);
      const dayStat = dailyMap.get(dateKey) ?? {
        revenue: 0,
        profit: 0,
        salesCount: 0,
        unitsSold: 0,
      };
      dayStat.revenue += sale.total;
      dayStat.profit += sale.profit;
      dayStat.salesCount += 1;

      for (const item of sale.items) {
        totalUnitsSold += item.quantity;
        dayStat.unitsSold += item.quantity;

        const curr = productStats.get(item.productId) ?? {
          unitsSold: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        };
        curr.unitsSold += item.quantity;
        curr.revenue += item.lineTotal;
        curr.cost += item.unitCost * item.quantity;
        curr.profit += item.lineProfit;
        productStats.set(item.productId, curr);
      }

      dailyMap.set(dateKey, dayStat);
    }

    let inventoryValueCost = 0;
    let inventoryValueSale = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const categoryAgg = new Map<
      string,
      {
        categoryId: string;
        name: string;
        color: string;
        productCount: number;
        unitsSold: number;
        revenue: number;
        profit: number;
      }
    >();

    for (const cat of categories) {
      categoryAgg.set(cat.id, {
        categoryId: cat.id,
        name: cat.name,
        color: cat.color,
        productCount: 0,
        unitsSold: 0,
        revenue: 0,
        profit: 0,
      });
    }

    const productPerformance: ProductPerformanceRow[] = products.map((p) => {
      inventoryValueCost += p.costPrice * p.stock;
      inventoryValueSale += p.salePrice * p.stock;
      if (p.stock <= 0) outOfStockCount += 1;
      else if (p.stock <= p.minStock) lowStockCount += 1;

      const stats = productStats.get(p.id) ?? {
        unitsSold: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };

      const marginPercent =
        stats.revenue > 0
          ? (stats.profit / stats.revenue) * 100
          : p.salePrice > 0
          ? ((p.salePrice - p.costPrice) / p.salePrice) * 100
          : 0;

      const revenueShare = totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0;

      const catEntry = categoryAgg.get(p.categoryId);
      if (catEntry) {
        catEntry.productCount += 1;
        catEntry.unitsSold += stats.unitsSold;
        catEntry.revenue += stats.revenue;
        catEntry.profit += stats.profit;
      }

      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        imageUrl: p.imageUrl,
        categoryName: p.category.name,
        categoryColor: p.category.color,
        unit: p.unit,
        stock: p.stock,
        minStock: p.minStock,
        costPrice: p.costPrice,
        salePrice: p.salePrice,
        unitsSold: stats.unitsSold,
        revenue: stats.revenue,
        cost: stats.cost,
        profit: stats.profit,
        marginPercent,
        revenueShare,
      };
    });

    productPerformance.sort((a, b) => b.revenue - a.revenue);

    const categoryPerformance: CategoryPerformanceRow[] = Array.from(categoryAgg.values())
      .map((c) => ({
        ...c,
        marginPercent: c.revenue > 0 ? (c.profit / c.revenue) * 100 : 0,
        revenueShare: totalRevenue > 0 ? (c.revenue / totalRevenue) * 100 : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const dailyTrend: DailyTrendPoint[] = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => {
        const [y, m, d] = date.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        const label = new Intl.DateTimeFormat("es-CO", {
          day: "2-digit",
          month: "short",
        }).format(dt);
        return {
          date,
          label,
          ...val,
        };
      });

    const paymentSummary: PaymentSummaryRow[] = Array.from(paymentStats.entries())
      .map(([paymentMethod, stat]) => ({
        paymentMethod,
        count: stat.count,
        total: stat.total,
        share: totalRevenue > 0 ? (stat.total / totalRevenue) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const salesCount = sales.length;
    const response: AnalyticsResponse = {
      range,
      summary: {
        totalRevenue,
        totalCost,
        totalProfit,
        averageMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
        salesCount,
        averageTicket: salesCount > 0 ? Math.round(totalRevenue / salesCount) : 0,
        totalUnitsSold,
        inventoryValueCost,
        inventoryValueSale,
        lowStockCount,
        outOfStockCount,
        totalProducts: products.length,
      },
      dailyTrend,
      productPerformance,
      categoryPerformance,
      paymentSummary,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "No se pudieron calcular las métricas de rendimiento" },
      { status: 500 }
    );
  }
}

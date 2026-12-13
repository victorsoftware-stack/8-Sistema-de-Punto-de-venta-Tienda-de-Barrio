import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createSaleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1, "La cantidad mínima es 1"),
      })
    )
    .min(1, "Agrega al menos un producto al carrito"),
  discount: z.coerce.number().int().min(0).optional().default(0),
  paymentMethod: z
    .enum(["EFECTIVO", "NEQUI", "DAVIPLATA", "TARJETA", "FIADO"])
    .default("EFECTIVO"),
  amountPaid: z.coerce.number().int().min(0).optional(),
  customerName: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(250).optional().nullable(),
});

function getStartDateForRange(range: string): Date | null {
  const now = new Date();
  if (range === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (range === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (range === "30d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  return null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") ?? "30d";
    const paymentMethod = searchParams.get("paymentMethod") ?? "all";
    const status = searchParams.get("status") ?? "all";
    const search = searchParams.get("search")?.trim().toLowerCase() ?? "";

    const startDate = getStartDateForRange(range);

    const sales = await prisma.sale.findMany({
      where: {
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
        ...(paymentMethod !== "all" ? { paymentMethod } : {}),
        ...(status !== "all" ? { status } : {}),
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                imageUrl: true,
                sku: true,
                unit: true,
              },
            },
          },
        },
        creditPayments: {
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const filtered = !search
      ? sales
      : sales.filter(
          (sale) =>
            sale.receiptNumber.toLowerCase().includes(search) ||
            (sale.customerName?.toLowerCase().includes(search) ?? false) ||
            sale.items.some((item) => item.productName.toLowerCase().includes(search))
        );

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("GET /api/sales error:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el historial de ventas" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createSaleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos de venta inválidos" },
        { status: 400 }
      );
    }

    const { items, discount, paymentMethod, customerName, notes } = parsed.data;

    // Agrupar items repetidos por productId
    const qtyByProduct = new Map<string, number>();
    for (const item of items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    const productIds = Array.from(qtyByProduct.keys());

    const sale = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));

      let subtotal = 0;
      let totalCost = 0;

      const lineItems: {
        productId: string;
        productName: string;
        quantity: number;
        unitPrice: number;
        unitCost: number;
        lineTotal: number;
        lineProfit: number;
        previousStock: number;
      }[] = [];

      for (const [productId, quantity] of qtyByProduct.entries()) {
        const prod = productMap.get(productId);
        if (!prod || !prod.active) {
          throw new Error("Uno de los productos ya no está disponible");
        }
        if (prod.stock < quantity) {
          throw new Error(
            `Stock insuficiente para "${prod.name}" (disponible: ${prod.stock}, solicitado: ${quantity})`
          );
        }

        const lineTotal = prod.salePrice * quantity;
        const lineCost = prod.costPrice * quantity;
        const lineProfit = lineTotal - lineCost;

        subtotal += lineTotal;
        totalCost += lineCost;

        lineItems.push({
          productId: prod.id,
          productName: prod.name,
          quantity,
          unitPrice: prod.salePrice,
          unitCost: prod.costPrice,
          lineTotal,
          lineProfit,
          previousStock: prod.stock,
        });
      }

      const safeDiscount = Math.min(discount, subtotal);
      const total = subtotal - safeDiscount;
      const profit = total - totalCost;

      const amountPaid =
        paymentMethod === "FIADO"
          ? parsed.data.amountPaid ?? 0
          : paymentMethod === "EFECTIVO"
          ? parsed.data.amountPaid ?? total
          : total;

      if (paymentMethod === "EFECTIVO" && amountPaid < total) {
        throw new Error("El efectivo recibido no puede ser menor al total a cobrar");
      }

      const changeAmount = paymentMethod === "EFECTIVO" ? Math.max(0, amountPaid - total) : 0;

      const now = new Date();
      const yyyymmdd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        "0"
      )}${String(now.getDate()).padStart(2, "0")}`;

      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const todayCount = await tx.sale.count({
        where: { createdAt: { gte: startOfDay } },
      });

      const receiptNumber = `VTA-${yyyymmdd}-${String(todayCount + 1).padStart(
        4,
        "0"
      )}-${String(now.getTime()).slice(-3)}`;

      const createdSale = await tx.sale.create({
        data: {
          receiptNumber,
          subtotal,
          discount: safeDiscount,
          total,
          totalCost,
          profit,
          amountPaid,
          changeAmount,
          paymentMethod,
          customerName: customerName || null,
          notes: notes || null,
          status: "COMPLETADA",
          items: {
            create: lineItems.map((li) => ({
              productId: li.productId,
              productName: li.productName,
              quantity: li.quantity,
              unitPrice: li.unitPrice,
              unitCost: li.unitCost,
              lineTotal: li.lineTotal,
              lineProfit: li.lineProfit,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  imageUrl: true,
                  sku: true,
                  unit: true,
                },
              },
            },
          },
        },
      });

      for (const li of lineItems) {
        const newStock = li.previousStock - li.quantity;
        await tx.product.update({
          where: { id: li.productId },
          data: { stock: newStock },
        });

        await tx.stockMovement.create({
          data: {
            productId: li.productId,
            type: "VENTA",
            quantity: -li.quantity,
            previousStock: li.previousStock,
            newStock,
            reason: `Venta ${receiptNumber}`,
          },
        });
      }

      return createdSale;
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al registrar la venta";
    const status = message.includes("Stock insuficiente") || message.includes("efectivo") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

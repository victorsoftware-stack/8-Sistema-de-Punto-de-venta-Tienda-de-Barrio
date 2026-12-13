import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: { imageUrl: true, sku: true, unit: true },
            },
          },
        },
      },
    });

    if (!sale) {
      return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
    }

    return NextResponse.json(sale);
  } catch (error) {
    console.error("GET /api/sales/[id] error:", error);
    return NextResponse.json({ error: "Error al obtener venta" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    if (body?.action !== "CANCEL") {
      return NextResponse.json({ error: "Acción no soportada" }, { status: 400 });
    }

    const updatedSale = await prisma.$transaction(async (tx) => {
      const existing = await tx.sale.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!existing) {
        throw new Error("NOT_FOUND");
      }

      if (existing.status === "ANULADA") {
        throw new Error("ALREADY_CANCELLED");
      }

      const cancelled = await tx.sale.update({
        where: { id },
        data: { status: "ANULADA" },
        include: {
          items: {
            include: {
              product: {
                select: { imageUrl: true, sku: true, unit: true },
              },
            },
          },
        },
      });

      for (const item of existing.items) {
        const prod = await tx.product.findUnique({ where: { id: item.productId } });
        if (!prod) continue;

        const newStock = prod.stock + item.quantity;
        await tx.product.update({
          where: { id: prod.id },
          data: { stock: newStock },
        });

        await tx.stockMovement.create({
          data: {
            productId: prod.id,
            type: "ANULACION",
            quantity: item.quantity,
            previousStock: prod.stock,
            newStock,
            reason: `Anulación de venta ${existing.receiptNumber}`,
          },
        });
      }

      return cancelled;
    });

    return NextResponse.json(updatedSale);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
      }
      if (error.message === "ALREADY_CANCELLED") {
        return NextResponse.json({ error: "Esta venta ya fue anulada" }, { status: 400 });
      }
    }
    console.error("PATCH /api/sales/[id] error:", error);
    return NextResponse.json({ error: "Error al anular la venta" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const paymentSchema = z.object({
  amount: z.coerce.number().int().min(1, "El abono debe ser mayor a $0"),
  paymentMethod: z
    .enum(["EFECTIVO", "NEQUI", "DAVIPLATA", "TARJETA"])
    .default("EFECTIVO"),
  notes: z.string().trim().max(160).optional().nullable(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = paymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id },
        include: { creditPayments: true },
      });

      if (!sale) throw new Error("NOT_FOUND");
      if (sale.status === "ANULADA") throw new Error("CANCELLED");
      if (sale.paymentMethod !== "FIADO") throw new Error("NOT_FIADO");

      const remaining = Math.max(0, sale.total - sale.amountPaid);
      if (remaining <= 0) throw new Error("ALREADY_PAID");
      if (parsed.data.amount > remaining) {
        throw new Error(`El abono supera el saldo pendiente (${remaining})`);
      }

      await tx.creditPayment.create({
        data: {
          saleId: id,
          amount: parsed.data.amount,
          paymentMethod: parsed.data.paymentMethod,
          notes: parsed.data.notes || null,
        },
      });

      return tx.sale.update({
        where: { id },
        data: {
          amountPaid: sale.amountPaid + parsed.data.amount,
        },
        include: {
          items: {
            include: {
              product: { select: { imageUrl: true, sku: true, unit: true } },
            },
          },
          creditPayments: { orderBy: { createdAt: "desc" } },
        },
      });
    });

    return NextResponse.json(updated, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Error registrando abono";
    if (msg === "NOT_FOUND") {
      return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
    }
    if (msg === "CANCELLED" || msg === "NOT_FIADO" || msg === "ALREADY_PAID" || msg.includes("supera")) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error("POST /api/sales/[id]/payments error:", error);
    return NextResponse.json({ error: "Error registrando abono" }, { status: 500 });
  }
}

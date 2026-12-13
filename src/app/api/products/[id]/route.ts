import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const isSafeImageUrl = (val: string) =>
  val.startsWith("/products/") ||
  val.startsWith("/api/uploads/") ||
  /^https:\/\/[^\s]+$/i.test(val);

const updateProductSchema = z.object({
  sku: z.string().trim().min(2).max(32).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(300).optional().nullable(),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .refine(isSafeImageUrl, "URL de imagen no permitida")
    .optional(),
  costPrice: z.coerce.number().int().min(0).optional(),
  salePrice: z.coerce.number().int().min(1).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  stockDelta: z.coerce.number().int().optional(),
  movementType: z.enum(["ENTRADA", "AJUSTE", "MERMA"]).optional(),
  movementReason: z.string().trim().max(200).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  unit: z.string().trim().min(1).max(40).optional(),
  categoryId: z.string().trim().min(1).optional(),
  active: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        stockMovements: {
          orderBy: { createdAt: "desc" },
          take: 15,
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json({ error: "Error al obtener producto" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const data = parsed.data;

    if (data.sku && data.sku.toUpperCase() !== current.sku) {
      const duplicate = await prisma.product.findUnique({
        where: { sku: data.sku.toUpperCase() },
      });
      if (duplicate) {
        return NextResponse.json(
          { error: `El código ${data.sku.toUpperCase()} ya está en uso` },
          { status: 409 }
        );
      }
    }

    let nextStock = current.stock;
    if (typeof data.stockDelta === "number" && data.stockDelta !== 0) {
      nextStock = Math.max(0, current.stock + data.stockDelta);
    } else if (typeof data.stock === "number") {
      nextStock = data.stock;
    }

    const stockDiff = nextStock - current.stock;

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: {
          ...(data.sku !== undefined ? { sku: data.sku.toUpperCase() } : {}),
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
          ...(data.costPrice !== undefined ? { costPrice: data.costPrice } : {}),
          ...(data.salePrice !== undefined ? { salePrice: data.salePrice } : {}),
          ...(data.minStock !== undefined ? { minStock: data.minStock } : {}),
          ...(data.unit !== undefined ? { unit: data.unit } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
          stock: nextStock,
        },
        include: { category: true },
      });

      if (stockDiff !== 0) {
        const movementType =
          data.movementType ?? (stockDiff > 0 ? "ENTRADA" : "AJUSTE");
        await tx.stockMovement.create({
          data: {
            productId: id,
            type: movementType,
            quantity: stockDiff,
            previousStock: current.stock,
            newStock: nextStock,
            reason:
              data.movementReason ||
              (stockDiff > 0 ? "Reposición de inventario" : "Ajuste manual de stock"),
          },
        });
      }

      return product;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json({ error: "Error al actualizar producto" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { saleItems: true } } },
    });

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    if (product._count.saleItems > 0) {
      await prisma.product.update({
        where: { id },
        data: { active: false },
      });
      return NextResponse.json({
        archived: true,
        message: "Producto archivado para conservar su historial de ventas",
      });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ deleted: true, message: "Producto eliminado" });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json({ error: "Error al eliminar producto" }, { status: 500 });
  }
}

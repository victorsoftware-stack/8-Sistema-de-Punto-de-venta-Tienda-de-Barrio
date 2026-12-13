import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const isSafeImageUrl = (val: string) =>
  val.startsWith("/products/") ||
  val.startsWith("/api/uploads/") ||
  /^https:\/\/[^\s]+$/i.test(val);

const createProductSchema = z.object({
  sku: z.string().trim().min(2, "El código SKU es obligatorio").max(32),
  name: z.string().trim().min(2, "El nombre es obligatorio").max(120),
  description: z.string().trim().max(300).optional().nullable(),
  imageUrl: z
    .string()
    .trim()
    .min(1, "La imagen es obligatoria")
    .refine(isSafeImageUrl, "URL de imagen no permitida (usa /products/, /api/uploads/ o https://)"),
  costPrice: z.coerce.number().int().min(0, "El costo no puede ser negativo"),
  salePrice: z.coerce.number().int().min(1, "El precio de venta debe ser mayor a 0"),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo"),
  minStock: z.coerce.number().int().min(0).default(5),
  unit: z.string().trim().min(1).max(40).default("unidad"),
  categoryId: z.string().trim().min(1, "Selecciona una categoría"),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const categoryId = searchParams.get("categoryId")?.trim() ?? "";
    const stockFilter = searchParams.get("stockFilter")?.trim() ?? "all";
    const includeInactive = searchParams.get("includeInactive") === "true";

    const products = await prisma.product.findMany({
      where: {
        ...(includeInactive ? {} : { active: true }),
        ...(categoryId && categoryId !== "all" ? { categoryId } : {}),
      },
      include: {
        category: true,
      },
      orderBy: [{ name: "asc" }],
    });

    const normalizedSearch = search.toLowerCase();
    const filtered = products.filter((p) => {
      const matchesSearch =
        !normalizedSearch ||
        p.name.toLowerCase().includes(normalizedSearch) ||
        p.sku.toLowerCase().includes(normalizedSearch) ||
        p.category.name.toLowerCase().includes(normalizedSearch);

      if (!matchesSearch) return false;
      if (stockFilter === "low") return p.stock > 0 && p.stock <= p.minStock;
      if (stockFilter === "out") return p.stock <= 0;
      if (stockFilter === "ok") return p.stock > p.minStock;
      return true;
    });

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el inventario" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existingSku = await prisma.product.findUnique({
      where: { sku: data.sku.toUpperCase() },
    });

    if (existingSku) {
      return NextResponse.json(
        { error: `Ya existe un producto con el código ${data.sku.toUpperCase()}` },
        { status: 409 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: data.sku.toUpperCase(),
          name: data.name,
          description: data.description || null,
          imageUrl: data.imageUrl,
          costPrice: data.costPrice,
          salePrice: data.salePrice,
          stock: data.stock,
          minStock: data.minStock,
          unit: data.unit,
          categoryId: data.categoryId,
        },
        include: { category: true },
      });

      if (data.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            type: "ENTRADA",
            quantity: data.stock,
            previousStock: 0,
            newStock: data.stock,
            reason: "Creación de producto con stock inicial",
          },
        });
      }

      return created;
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Error al crear el producto" },
      { status: 500 }
    );
  }
}

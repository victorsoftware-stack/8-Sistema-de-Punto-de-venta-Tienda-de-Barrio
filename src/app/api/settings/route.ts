import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const updateSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80).optional(),
  subtitle: z.string().trim().max(100).optional(),
  taxId: z.string().trim().max(40).optional(),
  address: z.string().trim().max(140).optional(),
  phone: z.string().trim().max(40).optional(),
  receiptFooter: z.string().trim().max(160).optional(),
  ownerPin: z.string().regex(/^\d{4,6}$/, "El PIN debe tener entre 4 y 6 dígitos").optional(),
  cashierPin: z.string().regex(/^\d{4,6}$/, "El PIN debe tener entre 4 y 6 dígitos").optional(),
});

async function getOrCreateSettings() {
  return prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
}

export async function GET() {
  try {
    const settings = await getOrCreateSettings();
    return NextResponse.json({
      storeName: settings.storeName,
      subtitle: settings.subtitle,
      taxId: settings.taxId,
      address: settings.address,
      phone: settings.phone,
      receiptFooter: settings.receiptFooter,
      hasCustomPins: settings.ownerPin !== "1234" || settings.cashierPin !== "0000",
    });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: "No se pudo cargar la configuración" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    await getOrCreateSettings();
    const updated = await prisma.storeSettings.update({
      where: { id: "default" },
      data: parsed.data,
    });

    return NextResponse.json({
      storeName: updated.storeName,
      subtitle: updated.subtitle,
      taxId: updated.taxId,
      address: updated.address,
      phone: updated.phone,
      receiptFooter: updated.receiptFooter,
    });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json({ error: "Error guardando configuración" }, { status: 500 });
  }
}

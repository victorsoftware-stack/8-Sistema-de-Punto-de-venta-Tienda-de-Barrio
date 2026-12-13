import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const pinSchema = z.object({
  pin: z.string().trim().min(4).max(6),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = pinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "PIN inválido" }, { status: 400 });
    }

    const settings = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    if (parsed.data.pin === settings.ownerPin) {
      return NextResponse.json({ role: "OWNER" });
    }
    if (parsed.data.pin === settings.cashierPin) {
      return NextResponse.json({ role: "CASHIER" });
    }

    return NextResponse.json({ error: "PIN incorrecto" }, { status: 401 });
  } catch (error) {
    console.error("POST /api/auth/pin error:", error);
    return NextResponse.json({ error: "Error validando PIN" }, { status: 500 });
  }
}

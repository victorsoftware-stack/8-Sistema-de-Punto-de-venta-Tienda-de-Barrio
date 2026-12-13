import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET() {
  try {
    const dbPath = path.join(process.cwd(), "prisma", "dev.db");
    const buffer = await readFile(dbPath);
    const stamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="respaldo-la-tiendita-${stamp}.db"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/backup error:", error);
    return NextResponse.json(
      { error: "No se pudo generar el respaldo de la base de datos" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    const safeName = path.basename(filename);

    // OWASP A01: Strict allowlist filename pattern & resolved path containment
    const validPattern = /^prod-\d+-[a-f0-9]+\.(jpg|jpeg|png|webp|gif)$/i;
    if (!safeName || safeName !== filename || !validPattern.test(safeName)) {
      return NextResponse.json({ error: "Archivo inválido" }, { status: 400 });
    }

    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_MAP[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Tipo no soportado" }, { status: 400 });
    }

    const uploadsRoot = path.resolve(process.cwd(), "data", "uploads");
    const filePath = path.resolve(uploadsRoot, safeName);
    if (!filePath.startsWith(uploadsRoot + path.sep)) {
      return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Imagen no encontrada" }, { status: 404 });
  }
}

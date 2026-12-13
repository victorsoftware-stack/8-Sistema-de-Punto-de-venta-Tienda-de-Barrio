# La Tiendita POS — Sistema de Punto de Venta para Tienda de Barrio

Aplicación web full-stack para gestionar una tienda de barrio con catálogo visual de productos con fotos, punto de venta rápido en pesos colombianos (COP), control de inventario con alertas de stock, historial de ventas con abonos de Fiado, cierre de caja, tablas de rendimiento interactivas, modo diurno/oscuro, soporte Español/Inglés y controles de seguridad OWASP Top 10.

## Stack Tecnológico

- **Framework:** Next.js (App Router) + React + TypeScript
- **Diseño y Tipografía:** Tailwind CSS v4 · Tema **Mercado Fresco** (diurno) / **Mostrador Nocturno** (oscuro) · `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`)
- **Idiomas:** Español (`ES`) e Inglés (`EN`) con cambio en vivo
- **Base de Datos Local:** SQLite + Prisma ORM (`prisma/dev.db`) — funciona 100% sin internet
- **Imágenes:** Fotos locales en `public/products/` y subida dinámica segura en `data/uploads/` (validación de bytes mágicos + protección Path Traversal)
- **Tablas y Gráficas:** TanStack Table + Recharts + exportación CSV segura (mitigación CSV Formula Injection)

## Inicio Rápido

### Opción 1 — Doble clic en Windows
Haz doble clic en `iniciar-tienda.bat` para levantar el servidor local y abrir automáticamente `http://localhost:3000`.

### Opción 2 — Desde terminal (PowerShell)
```powershell
# 1. Instalar dependencias
npm install

# 2. Crear / sincronizar la base de datos local SQLite y cargar productos de ejemplo
npx prisma generate
npx prisma db push
npm run db:seed

# 3. Iniciar la aplicación
npm run dev
```

## Módulos Incluidos

- **Punto de Venta (`/`):** Cuadrícula visual con fotos, buscador por nombre o SKU (atajo `/`), carrito interactivo, descuentos, cálculo de devuelta en efectivo, métodos de pago (Efectivo, Nequi, Daviplata, Tarjeta, Fiado) y recibo térmico imprimible.
- **Inventario (`/inventario`):** Creación y edición de productos con subida real de fotos, costo vs. precio de venta con margen automático, reposición rápida/mermas y alertas visuales de stock bajo o agotado.
- **Ventas y Caja (`/ventas`):** Historial filtrable, cuadre de caja (Efectivo vs. Nequi/Digital vs. Fiado), **registro de abonos parciales/totales a Fiados**, reimpresión de recibos y anulación con devolución automática al inventario.
- **Rendimiento (`/rendimiento`):** KPIs de ingresos y ganancia real, evolución diaria, desglose por categoría y tablas interactivas ordenables y exportables a CSV (Ranking General, Más Vendidos, Más Rentables y Baja Rotación).
- **Configuración y Respaldo (`/configuracion`):** Personalización de datos del recibo (nombre, NIT, dirección, teléfono, pie de página), **PIN de Dueño (`1234`) y Cajero (`0000`)** y descarga de respaldo SQLite (`.db`) en 1 clic.

## Pruebas Funcionales y de Seguridad (OWASP Top 10)

Con el servidor corriendo en `http://localhost:3000`:
```powershell
node scripts/test-functional-and-owasp.mjs
```

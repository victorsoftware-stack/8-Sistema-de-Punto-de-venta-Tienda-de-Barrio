import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Abarrotes", slug: "abarrotes", color: "#15803D", icon: "Wheat" },
  { name: "Lácteos y Huevos", slug: "lacteos-huevos", color: "#0284C7", icon: "Milk" },
  { name: "Bebidas", slug: "bebidas", color: "#E11D48", icon: "CupSoda" },
  { name: "Panadería y Snacks", slug: "panaderia-snacks", color: "#D97706", icon: "Croissant" },
  { name: "Aseo del Hogar", slug: "aseo-hogar", color: "#7C3AED", icon: "Sparkles" },
];

const PRODUCTS = [
  // Abarrotes
  {
    sku: "ABR-001",
    name: "Arroz Blanco Premium 500g",
    description: "Arroz grano largo seleccionado de cocina diaria.",
    imageUrl: "/products/arroz-500g.jpg",
    costPrice: 1950,
    salePrice: 2600,
    stock: 42,
    minStock: 10,
    unit: "bolsa 500g",
    categorySlug: "abarrotes",
  },
  {
    sku: "ABR-002",
    name: "Aceite Vegetal Girasol 1L",
    description: "Aceite vegetal puro en botella de 1 litro.",
    imageUrl: "/products/aceite-1l.jpg",
    costPrice: 7400,
    salePrice: 9500,
    stock: 16,
    minStock: 6,
    unit: "botella 1L",
    categorySlug: "abarrotes",
  },
  {
    sku: "ABR-003",
    name: "Panela Campesina Redonda x2",
    description: "Panela artesanal de caña, paquete por dos unidades.",
    imageUrl: "/products/panela-redonda.jpg",
    costPrice: 3600,
    salePrice: 4800,
    stock: 22,
    minStock: 8,
    unit: "paquete x2",
    categorySlug: "abarrotes",
  },
  {
    sku: "ABR-004",
    name: "Café Molido Tradicional 250g",
    description: "Café 100% colombiano tostión media molido.",
    imageUrl: "/products/cafe-molido.jpg",
    costPrice: 6800,
    salePrice: 9200,
    stock: 5,
    minStock: 6,
    unit: "bolsa 250g",
    categorySlug: "abarrotes",
  },


  // Lácteos y Huevos
  {
    sku: "LAC-001",
    name: "Leche Entera Fresca 1L",
    description: "Leche entera pasteurizada en bolsa de 1 litro.",
    imageUrl: "/products/leche-bolsa.jpg",
    costPrice: 3300,
    salePrice: 4300,
    stock: 28,
    minStock: 10,
    unit: "bolsa 1L",
    categorySlug: "lacteos-huevos",
  },
  {
    sku: "LAC-002",
    name: "Huevos Rojos AA Cubeta x12",
    description: "Huevos frescos de granja tamaño AA, docena.",
    imageUrl: "/products/huevos-cubeta.jpg",
    costPrice: 6800,
    salePrice: 8600,
    stock: 19,
    minStock: 8,
    unit: "cubeta x12",
    categorySlug: "lacteos-huevos",
  },
  {
    sku: "LAC-003",
    name: "Queso Campesino Fresco 250g",
    description: "Queso campesino artesanal bajo en sal.",
    imageUrl: "/products/queso-campesino.jpg",
    costPrice: 5200,
    salePrice: 7000,
    stock: 4,
    minStock: 6,
    unit: "bloque 250g",
    categorySlug: "lacteos-huevos",
  },

  // Panadería y Snacks
  {
    sku: "PAN-001",
    name: "Arepas de Maíz Blanco x5",
    description: "Arepas tradicionales listas para asar, paquete x5.",
    imageUrl: "/products/arepas-maiz.jpg",
    costPrice: 2800,
    salePrice: 3900,
    stock: 25,
    minStock: 8,
    unit: "paquete x5",
    categorySlug: "panaderia-snacks",
  },
  {
    sku: "PAN-002",
    name: "Pan Tajado Familiar",
    description: "Pan blanco tajado suave ideal para desayunos.",
    imageUrl: "/products/pan-tajado.jpg",
    costPrice: 4200,
    salePrice: 5600,
    stock: 14,
    minStock: 5,
    unit: "bolsa 450g",
    categorySlug: "panaderia-snacks",
  },
  {
    sku: "PAN-003",
    name: "Papas Fritas Paquete Familiar",
    description: "Papas crocantes con sal marina, tamaño familiar.",
    imageUrl: "/products/papas-paquete.jpg",
    costPrice: 3100,
    salePrice: 4500,
    stock: 30,
    minStock: 8,
    unit: "paquete 115g",
    categorySlug: "panaderia-snacks",
  },

  // Bebidas
  {
    sku: "BEB-001",
    name: "Gaseosa Manzana 1.5L",
    description: "Bebida gaseosa sabor manzana bien fría.",
    imageUrl: "/products/gaseosa-manzana.jpg",
    costPrice: 3800,
    salePrice: 5200,
    stock: 34,
    minStock: 10,
    unit: "botella 1.5L",
    categorySlug: "bebidas",
  },
  {
    sku: "BEB-002",
    name: "Agua Purificada 600ml",
    description: "Agua mineral sin gas botella personal.",
    imageUrl: "/products/agua-botella.jpg",
    costPrice: 1100,
    salePrice: 2000,
    stock: 48,
    minStock: 12,
    unit: "botella 600ml",
    categorySlug: "bebidas",
  },

  // Aseo del Hogar
  {
    sku: "ASE-001",
    name: "Jabón Azul de Lavar Barra",
    description: "Jabón multiusos tradicional para ropa y cocina.",
    imageUrl: "/products/jabon-barra.jpg",
    costPrice: 2100,
    salePrice: 2900,
    stock: 20,
    minStock: 6,
    unit: "barra 300g",
    categorySlug: "aseo-hogar",
  },
  {
    sku: "ASE-002",
    name: "Papel Higiénico Doble Hoja x4",
    description: "Paquete de 4 rollos suaves doble hoja.",
    imageUrl: "/products/papel-higienico.jpg",
    costPrice: 5400,
    salePrice: 7400,
    stock: 3,
    minStock: 5,
    unit: "paquete x4",
    categorySlug: "aseo-hogar",
  },
];

async function main() {
  console.log("Sembrando base de datos de Tienda de Barrio POS...");

  // 1. Categorías
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, color: cat.color, icon: cat.icon },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 2. Productos
  const productMap = new Map<
    string,
    { id: string; name: string; costPrice: number; salePrice: number; stock: number }
  >();

  for (const prod of PRODUCTS) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const record = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        name: prod.name,
        description: prod.description,
        imageUrl: prod.imageUrl,
        costPrice: prod.costPrice,
        salePrice: prod.salePrice,
        unit: prod.unit,
        categoryId,
      },
      create: {
        sku: prod.sku,
        name: prod.name,
        description: prod.description,
        imageUrl: prod.imageUrl,
        costPrice: prod.costPrice,
        salePrice: prod.salePrice,
        stock: prod.stock,
        minStock: prod.minStock,
        unit: prod.unit,
        categoryId,
      },
    });

    productMap.set(prod.sku, {
      id: record.id,
      name: record.name,
      costPrice: record.costPrice,
      salePrice: record.salePrice,
      stock: record.stock,
    });
  }

  // 3. Ventas de ejemplo (solo si no existen ventas previas)
  const existingSales = await prisma.sale.count();
  if (existingSales === 0) {
    const now = new Date();
    const daysAgo = (days: number, hour: number, minute: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      d.setHours(hour, minute, 0, 0);
      if (days === 0 && d.getTime() > now.getTime()) {
        // Si es temprano en la mañana, ubica las ventas demo de hoy unos minutos antes de la hora actual
        const minutesBack = Math.max(15, (11 - hour) * 35 + minute);
        return new Date(now.getTime() - minutesBack * 60 * 1000);
      }
      return d;
    };

    const sampleSales: {
      daysBack: number;
      hour: number;
      minute: number;
      paymentMethod: string;
      customerName?: string;
      discount?: number;
      items: { sku: string; qty: number }[];
    }[] = [
      // Hace 12 a 7 días
      {
        daysBack: 12,
        hour: 9,
        minute: 15,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 2 },
          { sku: "PAN-001", qty: 2 },
          { sku: "LAC-002", qty: 1 },
        ],
      },
      {
        daysBack: 12,
        hour: 16,
        minute: 40,
        paymentMethod: "NEQUI",
        items: [
          { sku: "ABR-001", qty: 3 },
          { sku: "ABR-002", qty: 1 },
          { sku: "BEB-001", qty: 1 },
        ],
      },
      {
        daysBack: 11,
        hour: 10,
        minute: 5,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 3 },
          { sku: "PAN-002", qty: 1 },
          { sku: "LAC-003", qty: 1 },
        ],
      },
      {
        daysBack: 10,
        hour: 13,
        minute: 22,
        paymentMethod: "DAVIPLATA",
        items: [
          { sku: "BEB-001", qty: 2 },
          { sku: "PAN-003", qty: 2 },
          { sku: "BEB-002", qty: 3 },
        ],
      },
      {
        daysBack: 9,
        hour: 8,
        minute: 50,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "ABR-004", qty: 1 },
          { sku: "ABR-003", qty: 2 },
          { sku: "LAC-001", qty: 2 },
        ],
      },
      {
        daysBack: 8,
        hour: 18,
        minute: 12,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "ABR-001", qty: 4 },
          { sku: "LAC-002", qty: 2 },
          { sku: "ASE-002", qty: 1 },
        ],
      },
      {
        daysBack: 7,
        hour: 11,
        minute: 30,
        paymentMethod: "NEQUI",
        items: [
          { sku: "LAC-001", qty: 2 },
          { sku: "PAN-001", qty: 3 },
          { sku: "LAC-003", qty: 1 },
        ],
      },
      // Últimos 6 días
      {
        daysBack: 6,
        hour: 9,
        minute: 45,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "ABR-001", qty: 2 },
          { sku: "ABR-002", qty: 1 },
          { sku: "BEB-001", qty: 2 },
        ],
      },
      {
        daysBack: 6,
        hour: 17,
        minute: 10,
        paymentMethod: "TARJETA",
        items: [
          { sku: "LAC-002", qty: 2 },
          { sku: "ABR-004", qty: 1 },
          { sku: "PAN-002", qty: 2 },
        ],
      },
      {
        daysBack: 5,
        hour: 8,
        minute: 30,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 4 },
          { sku: "PAN-001", qty: 2 },
          { sku: "BEB-002", qty: 2 },
        ],
      },
      {
        daysBack: 5,
        hour: 15,
        minute: 20,
        paymentMethod: "NEQUI",
        items: [
          { sku: "BEB-001", qty: 3 },
          { sku: "PAN-003", qty: 3 },
          { sku: "ASE-001", qty: 1 },
        ],
      },
      {
        daysBack: 4,
        hour: 11,
        minute: 0,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "ABR-001", qty: 3 },
          { sku: "ABR-003", qty: 1 },
          { sku: "LAC-002", qty: 1 },
        ],
      },
      {
        daysBack: 4,
        hour: 19,
        minute: 5,
        paymentMethod: "FIADO",
        customerName: "Doña Marta (Apto 202)",
        items: [
          { sku: "LAC-001", qty: 2 },
          { sku: "PAN-001", qty: 2 },
          { sku: "LAC-003", qty: 1 },
        ],
      },
      {
        daysBack: 3,
        hour: 10,
        minute: 15,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "BEB-002", qty: 5 },
          { sku: "PAN-003", qty: 2 },
          { sku: "BEB-001", qty: 1 },
        ],
      },
      {
        daysBack: 3,
        hour: 16,
        minute: 48,
        paymentMethod: "DAVIPLATA",
        items: [
          { sku: "ABR-002", qty: 2 },
          { sku: "ABR-001", qty: 2 },
          { sku: "ASE-002", qty: 1 },
        ],
      },
      {
        daysBack: 2,
        hour: 8,
        minute: 20,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 3 },
          { sku: "LAC-002", qty: 2 },
          { sku: "PAN-002", qty: 1 },
        ],
      },
      {
        daysBack: 2,
        hour: 14,
        minute: 35,
        paymentMethod: "NEQUI",
        items: [
          { sku: "ABR-004", qty: 2 },
          { sku: "ABR-003", qty: 2 },
          { sku: "PAN-001", qty: 2 },
        ],
      },
      {
        daysBack: 1,
        hour: 9,
        minute: 10,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 2 },
          { sku: "PAN-001", qty: 2 },
          { sku: "LAC-003", qty: 2 },
        ],
      },
      {
        daysBack: 1,
        hour: 12,
        minute: 40,
        paymentMethod: "NEQUI",
        items: [
          { sku: "BEB-001", qty: 2 },
          { sku: "BEB-002", qty: 4 },
          { sku: "PAN-003", qty: 2 },
        ],
      },
      {
        daysBack: 1,
        hour: 18,
        minute: 25,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "ABR-001", qty: 3 },
          { sku: "LAC-002", qty: 1 },
        ],
      },
      // Ventas de HOY
      {
        daysBack: 0,
        hour: 7,
        minute: 45,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "LAC-001", qty: 2 },
          { sku: "PAN-001", qty: 2 },
          { sku: "LAC-002", qty: 1 },
        ],
      },
      {
        daysBack: 0,
        hour: 8,
        minute: 30,
        paymentMethod: "NEQUI",
        items: [
          { sku: "ABR-004", qty: 1 },
          { sku: "PAN-002", qty: 1 },
          { sku: "LAC-003", qty: 1 },
        ],
      },
      {
        daysBack: 0,
        hour: 9,
        minute: 18,
        paymentMethod: "EFECTIVO",
        items: [
          { sku: "BEB-002", qty: 3 },
          { sku: "PAN-003", qty: 2 },
        ],
      },
      {
        daysBack: 0,
        hour: 10,
        minute: 5,
        paymentMethod: "DAVIPLATA",
        items: [
          { sku: "ABR-001", qty: 2 },
          { sku: "ABR-002", qty: 1 },
          { sku: "BEB-001", qty: 1 },
        ],
      },
    ];

    let seq = 1;
    for (const s of sampleSales) {
      const createdAt = daysAgo(s.daysBack, s.hour, s.minute);
      let subtotal = 0;
      let totalCost = 0;

      const saleItemsData = s.items
        .map((item) => {
          const prod = productMap.get(item.sku);
          if (!prod) return null;
          const lineTotal = prod.salePrice * item.qty;
          const lineCost = prod.costPrice * item.qty;
          const lineProfit = lineTotal - lineCost;
          subtotal += lineTotal;
          totalCost += lineCost;
          return {
            productId: prod.id,
            productName: prod.name,
            quantity: item.qty,
            unitPrice: prod.salePrice,
            unitCost: prod.costPrice,
            lineTotal,
            lineProfit,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const discount = s.discount ?? 0;
      const total = Math.max(0, subtotal - discount);
      const profit = total - totalCost;
      const amountPaid =
        s.paymentMethod === "EFECTIVO"
          ? Math.ceil(total / 5000) * 5000
          : s.paymentMethod === "FIADO"
          ? 0
          : total;
      const changeAmount = s.paymentMethod === "EFECTIVO" ? Math.max(0, amountPaid - total) : 0;

      const yyyymmdd = createdAt.toISOString().slice(0, 10).replace(/-/g, "");
      const receiptNumber = `VTA-${yyyymmdd}-${String(seq++).padStart(4, "0")}`;

      await prisma.sale.create({
        data: {
          receiptNumber,
          subtotal,
          discount,
          total,
          totalCost,
          profit,
          amountPaid,
          changeAmount,
          paymentMethod: s.paymentMethod,
          customerName: s.customerName ?? null,
          status: "COMPLETADA",
          createdAt,
          items: {
            create: saleItemsData,
          },
        },
      });
    }

    // Registrar movimientos iniciales de stock
    for (const prod of productMap.values()) {
      await prisma.stockMovement.create({
        data: {
          productId: prod.id,
          type: "ENTRADA",
          quantity: prod.stock,
          previousStock: 0,
          newStock: prod.stock,
          reason: "Inventario inicial de apertura",
        },
      });
    }
  }

  console.log("Seed completado con éxito: 5 categorías, 14 productos y ventas históricas.");
}

main()
  .catch((err) => {
    console.error("Error ejecutando seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

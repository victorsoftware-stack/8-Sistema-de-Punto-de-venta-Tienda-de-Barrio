const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

const results = [];

async function test(category, name, fn) {
  try {
    const detail = await fn();
    results.push({ category, name, pass: true, detail: detail || "OK" });
    console.log(`PASS [${category}] ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ category, name, pass: false, detail: msg });
    console.error(`FAIL [${category}] ${name} — ${msg}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  console.log(`\nRunning Functional & OWASP Top 10 Suite against ${BASE_URL}\n`);

  // ==========================================
  // 1. FUNCTIONAL TESTS
  // ==========================================
  let categories = [];
  let createdProductId = null;

  await test("FUNC", "GET /api/categories returns seeded categories", async () => {
    const res = await fetch(`${BASE_URL}/api/categories`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    categories = await res.json();
    assert(Array.isArray(categories) && categories.length >= 5, "Expected >= 5 categories");
    return `${categories.length} categories loaded`;
  });

  await test("FUNC", "GET /api/products returns seeded products with images", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const products = await res.json();
    assert(Array.isArray(products) && products.length >= 14, "Expected >= 14 products");
    assert(products.every((p) => Boolean(p.imageUrl)), "Every product must have imageUrl");
    return `${products.length} products loaded`;
  });

  await test("FUNC", "POST /api/products creates product, PATCH adjusts stock", async () => {
    const catId = categories[0]?.id;
    assert(catId, "Missing categoryId");

    const createRes = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: `TST-${Date.now().toString().slice(-5)}`,
        name: "Producto Prueba Automatizada",
        imageUrl: "/products/arroz-500g.jpg",
        costPrice: 2000,
        salePrice: 3000,
        stock: 10,
        minStock: 3,
        unit: "unidad",
        categoryId: catId,
      }),
    });
    assert(createRes.status === 201, `Expected 201, got ${createRes.status}`);
    const created = await createRes.json();
    createdProductId = created.id;

    const patchRes = await fetch(`${BASE_URL}/api/products/${createdProductId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockDelta: 5, movementType: "ENTRADA" }),
    });
    assert(patchRes.status === 200, `Expected 200, got ${patchRes.status}`);
    const updated = await patchRes.json();
    assert(updated.stock === 15, `Expected stock 15, got ${updated.stock}`);
    return `Created ${created.sku}, stock 10 -> 15`;
  });

  await test("FUNC", "POST /api/sales creates sale, decrements stock & PATCH cancels restoring stock", async () => {
    assert(createdProductId, "Missing test product");
    const saleRes = await fetch(`${BASE_URL}/api/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ productId: createdProductId, quantity: 3 }],
        paymentMethod: "EFECTIVO",
        amountPaid: 10000,
      }),
    });
    assert(saleRes.status === 201, `Expected 201, got ${saleRes.status}`);
    const sale = await saleRes.json();
    assert(sale.total === 9000, `Expected total 9000, got ${sale.total}`);
    assert(sale.profit === 3000, `Expected profit 3000, got ${sale.profit}`);
    assert(sale.changeAmount === 1000, `Expected change 1000, got ${sale.changeAmount}`);

    const afterSaleProd = await (await fetch(`${BASE_URL}/api/products/${createdProductId}`)).json();
    assert(afterSaleProd.stock === 12, `Expected stock 12 after sale, got ${afterSaleProd.stock}`);

    const cancelRes = await fetch(`${BASE_URL}/api/sales/${sale.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    assert(cancelRes.status === 200, `Expected 200 on cancel, got ${cancelRes.status}`);

    const afterCancelProd = await (await fetch(`${BASE_URL}/api/products/${createdProductId}`)).json();
    assert(afterCancelProd.stock === 15, `Expected stock restored to 15, got ${afterCancelProd.stock}`);
    return `Sale ${sale.receiptNumber}: total 9000, change 1000, stock 15->12->15`;
  });

  await test("FUNC", "DELETE /api/products/[id] archives product with sales history", async () => {
    assert(createdProductId, "Missing test product");
    const delRes = await fetch(`${BASE_URL}/api/products/${createdProductId}`, {
      method: "DELETE",
    });
    assert(delRes.status === 200, `Expected 200, got ${delRes.status}`);
    const data = await delRes.json();
    assert(data.archived === true, "Product with sale history should be archived, not hard-deleted");
    return "Archived cleanly preserving sales history";
  });

  await test("FUNC", "GET /api/analytics returns KPIs, trend and performance tables", async () => {
    const res = await fetch(`${BASE_URL}/api/analytics?range=30d`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(data.summary && typeof data.summary.totalRevenue === "number", "Missing summary");
    assert(Array.isArray(data.productPerformance) && data.productPerformance.length >= 14, "Missing productPerformance");
    assert(Array.isArray(data.categoryPerformance) && data.categoryPerformance.length >= 5, "Missing categoryPerformance");
    return `Revenue ${data.summary.totalRevenue}, ${data.productPerformance.length} products ranked`;
  });

  // ==========================================
  // 2. OWASP TOP 10 DEFENSIVE SECURITY TESTS
  // ==========================================
  await test("OWASP-A05", "Security headers present & X-Powered-By disabled", async () => {
    const res = await fetch(`${BASE_URL}/`);
    const xfo = res.headers.get("x-frame-options");
    const xcto = res.headers.get("x-content-type-options");
    const ref = res.headers.get("referrer-policy");
    const csp = res.headers.get("content-security-policy");
    const xpb = res.headers.get("x-powered-by");

    assert(xfo === "DENY", `Expected X-Frame-Options=DENY, got ${xfo}`);
    assert(xcto === "nosniff", `Expected X-Content-Type-Options=nosniff, got ${xcto}`);
    assert(Boolean(ref), "Missing Referrer-Policy");
    assert(Boolean(csp && csp.includes("frame-ancestors 'none'")), "Missing or weak CSP");
    assert(!xpb, `X-Powered-By should be disabled, got ${xpb}`);
    return "X-Frame-Options, nosniff, Referrer-Policy, CSP verified; X-Powered-By absent";
  });

  await test("OWASP-A01", "Path traversal blocked on /api/uploads/[filename]", async () => {
    const res1 = await fetch(`${BASE_URL}/api/uploads/..%2F..%2Fpackage.json`);
    const res2 = await fetch(`${BASE_URL}/api/uploads/arbitrary.txt`);
    assert(res1.status === 400 || res1.status === 404, `Traversal not blocked: ${res1.status}`);
    assert(res2.status === 400, `Invalid filename not rejected: ${res2.status}`);
    return `Blocked with HTTP ${res1.status} and ${res2.status}`;
  });

  await test("OWASP-A03", "XSS javascript: imageUrl rejected & SQLi-like search handled safely", async () => {
    const catId = categories[0]?.id;
    const xssRes = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: "XSS-999",
        name: "XSS Test",
        imageUrl: "javascript:alert(1)",
        costPrice: 100,
        salePrice: 200,
        stock: 1,
        minStock: 1,
        categoryId: catId,
      }),
    });
    assert(xssRes.status === 400, `Expected 400 for javascript: URL, got ${xssRes.status}`);

    const sqliRes = await fetch(
      `${BASE_URL}/api/products?search=${encodeURIComponent("' OR '1'='1'; DROP TABLE Product;--")}`
    );
    assert(sqliRes.status === 200, `SQLi probe caused error ${sqliRes.status}`);
    const sqliData = await sqliRes.json();
    assert(Array.isArray(sqliData) && sqliData.length === 0, "SQLi probe should return empty array");
    return "javascript: URL rejected (400); SQLi string neutralized by Prisma";
  });

  await test("OWASP-A04", "Business logic tampering rejected (negative qty, insufficient cash, overselling)", async () => {
    const products = await (await fetch(`${BASE_URL}/api/products`)).json();
    const sample = products[0];

    const negRes = await fetch(`${BASE_URL}/api/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ productId: sample.id, quantity: -2 }],
        paymentMethod: "EFECTIVO",
        amountPaid: 10000,
      }),
    });
    assert(negRes.status === 400, `Negative qty should return 400, got ${negRes.status}`);

    const lowCashRes = await fetch(`${BASE_URL}/api/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ productId: sample.id, quantity: 1 }],
        paymentMethod: "EFECTIVO",
        amountPaid: 100,
      }),
    });
    assert(lowCashRes.status === 400, `Insufficient cash should return 400, got ${lowCashRes.status}`);

    const overStockRes = await fetch(`${BASE_URL}/api/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ productId: sample.id, quantity: sample.stock + 500 }],
        paymentMethod: "NEQUI",
      }),
    });
    assert(overStockRes.status === 400, `Overselling should return 400, got ${overStockRes.status}`);
    return "Negative qty (400), underpayment (400), and overselling (400) all rejected";
  });

  await test("FUNC", "GET /api/settings, POST /api/auth/pin & GET /api/backup work correctly", async () => {
    const setRes = await fetch(`${BASE_URL}/api/settings`);
    assert(setRes.status === 200, `Expected 200 on /api/settings, got ${setRes.status}`);
    const settings = await setRes.json();
    assert(Boolean(settings.storeName), "Missing storeName");

    const okPin = await fetch(`${BASE_URL}/api/auth/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "1234" }),
    });
    assert(okPin.status === 200, `Expected 200 for default Owner PIN, got ${okPin.status}`);
    const okData = await okPin.json();
    assert(okData.role === "OWNER", `Expected OWNER role, got ${okData.role}`);

    const badPin = await fetch(`${BASE_URL}/api/auth/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "9999" }),
    });
    assert(badPin.status === 401, `Expected 401 for wrong PIN, got ${badPin.status}`);

    const bakRes = await fetch(`${BASE_URL}/api/backup`);
    assert(bakRes.status === 200, `Expected 200 on /api/backup, got ${bakRes.status}`);
    const bakBuf = await bakRes.arrayBuffer();
    assert(bakBuf.byteLength > 1000, "Backup DB seems unexpectedly small");
    return `Settings OK, PIN auth (200/401) OK, SQLite backup ${bakBuf.byteLength} bytes`;
  });

  await test("OWASP-A08", "Spoofed image upload (HTML disguised as image/png) rejected by magic bytes", async () => {
    const formData = new FormData();
    const fakePng = new Blob(["<html><script>alert(1)</script></html>"], {
      type: "image/png",
    });
    formData.append("file", fakePng, "evil.png");

    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: "POST",
      body: formData,
    });
    assert(res.status === 400, `Spoofed PNG should return 400, got ${res.status}`);
    return "Spoofed PNG rejected with HTTP 400";
  });

  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\nSummary: ${passed}/${results.length} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

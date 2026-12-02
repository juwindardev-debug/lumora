/**
 * Lumora — realistic seed (fictional).
 *
 * 1 admin, 3 vendors (2 active + 1 pending), ~6 categories, ~18 products,
 * a buyer with an address + wishlist + reviews, and 2 completed orders that
 * demonstrate the core marketplace math: an order is split into one sub-order
 * per vendor, commission is taken per item, and each vendor gets a pending
 * payout (net = subtotal - commission).
 *
 * All money is integer cents. All demo users share the password "Password123!".
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth/password";
import {
  users,
  vendors,
  categories,
  products,
  productImages,
  reviews,
  addresses,
  orders,
  subOrders,
  orderItems,
  payouts,
  wishlistItems,
  auditLogs,
} from "../src/lib/db/schema";
import { priceLine, priceSubOrder } from "../src/lib/domain/money";

const DEMO_PASSWORD = "Password123!";

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

let orderSeq = 1000;
function nextOrderNo(): string {
  orderSeq += 1;
  return `LMR-${orderSeq}`;
}
function nextSubNo(): string {
  return `SUB-${orderSeq}-${Math.floor(Math.random() * 90 + 10)}`;
}

async function main() {
  console.log("Seeding Lumora…");
  await db.execute(sql`
    TRUNCATE TABLE
      users, vendors, categories, products, product_images, reviews,
      addresses, orders, sub_orders, order_items, payouts, wishlist_items,
      audit_logs
    RESTART IDENTITY CASCADE;
  `);

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  /* ------------------------------- users --------------------------------- */
  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@lumora.test",
      passwordHash,
      name: "Sari Admin",
      role: "admin",
    })
    .returning();

  const [buyer] = await db
    .insert(users)
    .values({
      email: "buyer@lumora.test",
      passwordHash,
      name: "Andi Pembeli",
      role: "customer",
    })
    .returning();

  const vendorUsers = await db
    .insert(users)
    .values([
      { email: "vendor.atelier@lumora.test", passwordHash, name: "Maya Atelier", role: "vendor" },
      { email: "vendor.ceramics@lumora.test", passwordHash, name: "Bima Keramik", role: "vendor" },
      { email: "vendor.loom@lumora.test", passwordHash, name: "Citra Tenun", role: "vendor" },
    ])
    .returning();

  /* ------------------------------ vendors -------------------------------- */
  const [atelier, ceramics, loom] = await db
    .insert(vendors)
    .values([
      {
        userId: vendorUsers[0].id,
        name: "Atelier Senja",
        slug: "atelier-senja",
        description: "Perhiasan & aksesori buatan tangan dengan sentuhan editorial.",
        status: "active",
        commissionBps: 1000,
      },
      {
        userId: vendorUsers[1].id,
        name: "Bima Keramik",
        slug: "bima-keramik",
        description: "Keramik stoneware fungsional, dibakar tangan satu per satu.",
        status: "active",
        commissionBps: 1200,
      },
      {
        userId: vendorUsers[2].id,
        name: "Citra Tenun",
        slug: "citra-tenun",
        description: "Tenun pewarna alam dari perajin lokal. (Menunggu persetujuan admin.)",
        status: "pending",
        commissionBps: 1000,
      },
    ])
    .returning();

  /* ----------------------------- categories ------------------------------ */
  const catRows = await db
    .insert(categories)
    .values([
      { name: "Perhiasan", slug: "perhiasan" },
      { name: "Keramik & Meja", slug: "keramik-meja" },
      { name: "Tekstil Rumah", slug: "tekstil-rumah" },
      { name: "Aksesori Kulit", slug: "aksesori-kulit" },
      { name: "Pencahayaan", slug: "pencahayaan" },
      { name: "Seni & Dekorasi", slug: "seni-dekorasi" },
    ])
    .returning();
  const cat = (slug: string) => catRows.find((c) => c.slug === slug)!.id;

  /* ------------------------------ products ------------------------------- */
  type P = {
    vendorId: string;
    categoryId: string;
    name: string;
    slug: string;
    description: string;
    priceCents: number;
    stock: number;
    imageUrl: string;
    isActive?: boolean;
  };

  const productSeed: P[] = [
    // Atelier Senja
    { vendorId: atelier.id, categoryId: cat("perhiasan"), name: "Kalung Bulan Emas", slug: "kalung-bulan-emas", description: "Kalung lapis emas dengan liontin bulan sabit.", priceCents: 485_000, stock: 14, imageUrl: "https://picsum.photos/seed/lumora-necklace/800/800" },
    { vendorId: atelier.id, categoryId: cat("perhiasan"), name: "Anting Titis", slug: "anting-titis", description: "Anting drop minimalis, ringan dipakai seharian.", priceCents: 275_000, stock: 22, imageUrl: "https://picsum.photos/seed/lumora-earrings/800/800" },
    { vendorId: atelier.id, categoryId: cat("aksesori-kulit"), name: "Gelang Kulit Sena", slug: "gelang-kulit-sena", description: "Gelang kulit asli dengan kancing kuningan.", priceCents: 190_000, stock: 30, imageUrl: "https://picsum.photos/seed/lumora-bracelet/800/800" },
    { vendorId: atelier.id, categoryId: cat("perhiasan"), name: "Cincin Signet Perak", slug: "cincin-signet-perak", description: "Cincin signet perak 925 dengan ukiran tangan.", priceCents: 520_000, stock: 8, imageUrl: "https://picsum.photos/seed/lumora-ring/800/800" },
    // Bima Keramik
    { vendorId: ceramics.id, categoryId: cat("keramik-meja"), name: "Mangkuk Stoneware Oat", slug: "mangkuk-stoneware-oat", description: "Mangkuk sarapan stoneware glasir oat, 450ml.", priceCents: 165_000, stock: 40, imageUrl: "https://picsum.photos/seed/lumora-bowl/800/800" },
    { vendorId: ceramics.id, categoryId: cat("keramik-meja"), name: "Piring Dinar", slug: "piring-dinar", description: "Piring saji 26cm, tepi reaktif glasir.", priceCents: 240_000, stock: 25, imageUrl: "https://picsum.photos/seed/lumora-plate/800/800" },
    { vendorId: ceramics.id, categoryId: cat("keramik-meja"), name: "Cangkir Kopi Terra", slug: "cangkir-kopi-terra", description: "Cangkir kopi 220ml dengan pegangan tebal.", priceCents: 120_000, stock: 60, imageUrl: "https://picsum.photos/seed/lumora-mug/800/800" },
    { vendorId: ceramics.id, categoryId: cat("seni-dekorasi"), name: "Vas Bunga Tala", slug: "vas-bunga-tala", description: "Vas dekoratif tinggi 30cm, tekstur matte.", priceCents: 380_000, stock: 12, imageUrl: "https://picsum.photos/seed/lumora-vase/800/800" },
    { vendorId: ceramics.id, categoryId: cat("keramik-meja"), name: "Set Alat Makan Duo", slug: "set-alat-makan-duo", description: "Set 2 piring + 2 mangkuk, kurasi warna bumi.", priceCents: 620_000, stock: 10, imageUrl: "https://picsum.photos/seed/lumora-set/800/800" },
    { vendorId: ceramics.id, categoryId: cat("pencahayaan"), name: "Lampu Meja Lumut", slug: "lampu-meja-lumut", description: "Lampu meja keramik dengan kapas linen.", priceCents: 540_000, stock: 6, imageUrl: "https://picsum.photos/seed/lumora-lamp/800/800" },
    // Citra Tenun (pending vendor — products exist but store not yet approved)
    { vendorId: loom.id, categoryId: cat("tekstil-rumah"), name: "Sarung Bantal Tenun", slug: "sarung-bantal-tenun", description: "Sarung bantal tenun pewarna alam, 45x45cm.", priceCents: 210_000, stock: 18, imageUrl: "https://picsum.photos/seed/lumora-cushion/800/800" },
    { vendorId: loom.id, categoryId: cat("tekstil-rumah"), name: "Selimut Tenun Sumba", slug: "selimut-tenun-sumba", description: "Selimut tenun motif klasik, 200x140cm.", priceCents: 890_000, stock: 5, imageUrl: "https://picsum.photos/seed/lumora-blanket/800/800" },
    { vendorId: loom.id, categoryId: cat("tekstil-rumah"), name: "Taplak Meja Lurik", slug: "taplak-meja-lurik", description: "Taplak meja lurik 150x100cm.", priceCents: 185_000, stock: 20, imageUrl: "https://picsum.photos/seed/lumora-runner/800/800" },
  ];

  const productRows = await db.insert(products).values(productSeed).returning();
  const prod = (slug: string) => productRows.find((p) => p.slug === slug)!;

  // A couple of extra gallery images for a few products.
  await db.insert(productImages).values([
    { productId: prod("kalung-bulan-emas").id, url: "https://picsum.photos/seed/lumora-necklace-2/800/800", position: 1 },
    { productId: prod("kalung-bulan-emas").id, url: "https://picsum.photos/seed/lumora-necklace-3/800/800", position: 2 },
    { productId: prod("mangkuk-stoneware-oat").id, url: "https://picsum.photos/seed/lumora-bowl-2/800/800", position: 1 },
  ]);

  /* ------------------------------ address -------------------------------- */
  await db.insert(addresses).values({
    userId: buyer.id,
    label: "Rumah",
    recipient: "Andi Pembeli",
    phone: "081200000001",
    line1: "Jl. Cendana No. 12, Menteng",
    city: "Jakarta Pusat",
    postalCode: "10310",
    isDefault: true,
  });

  /* ------------------------- reviews & wishlist -------------------------- */
  await db.insert(reviews).values([
    { productId: prod("mangkuk-stoneware-oat").id, userId: buyer.id, rating: 5, body: "Glasirnya cantik, pas untuk sarapan." },
  ]);
  await db.insert(wishlistItems).values([
    { userId: buyer.id, productId: prod("cincin-signet-perak").id },
    { userId: buyer.id, productId: prod("vas-bunga-tala").id },
  ]);

  /* ----------------------- orders (multi-vendor) ------------------------- */
  // Helper: build one order with lines grouped per vendor, split into sub-orders,
  // compute commission + payout per sub-order, snapshot item names/prices.
  async function createOrder(opts: {
    number: string;
    createdAt: Date;
    lines: { productSlug: string; quantity: number }[];
  }) {
    const [order] = await db
      .insert(orders)
      .values({
        userId: buyer.id,
        number: opts.number,
        status: "paid",
        shippingRecipient: "Andi Pembeli",
        shippingPhone: "081200000001",
        shippingLine1: "Jl. Cendana No. 12, Menteng",
        shippingCity: "Jakarta Pusat",
        shippingPostalCode: "10310",
        paymentMethod: "qris",
        createdAt: opts.createdAt,
      })
      .returning();

    // Group priced lines by vendor.
    const byVendor = new Map<
      string,
      { lineTotalCents: number; commissionCents: number; productId: string; name: string; unit: number; qty: number; bps: number }[]
    >();
    for (const l of opts.lines) {
      const p = prod(l.productSlug);
      const v = productRows.find((x) => x.id === p.id)!;
      const vendor = [atelier, ceramics, loom].find((vv) => vv.id === v.vendorId)!;
      const priced = priceLine({ unitPriceCents: p.priceCents, quantity: l.quantity }, vendor.commissionBps);
      const arr = byVendor.get(vendor.id) ?? [];
      arr.push({
        lineTotalCents: priced.lineTotalCents,
        commissionCents: priced.commissionCents,
        productId: p.id,
        name: p.name,
        unit: p.priceCents,
        qty: l.quantity,
        bps: vendor.commissionBps,
      });
      byVendor.set(vendor.id, arr);
    }

    let orderSubtotal = 0;
    for (const [vendorId, lines] of byVendor) {
      const totals = priceSubOrder(lines);
      orderSubtotal += totals.subtotalCents;
      const [sub] = await db
        .insert(subOrders)
        .values({
          orderId: order.id,
          vendorId,
          number: nextSubNo(),
          status: "completed",
          subtotalCents: totals.subtotalCents,
          commissionCents: totals.commissionCents,
          payoutCents: totals.payoutCents,
          createdAt: opts.createdAt,
        })
        .returning();

      await db.insert(orderItems).values(
        lines.map((l) => ({
          subOrderId: sub.id,
          productId: l.productId,
          productNameSnapshot: l.name,
          unitPriceCents: l.unit,
          quantity: l.qty,
          lineTotalCents: l.lineTotalCents,
          commissionBps: l.bps,
          commissionCents: l.commissionCents,
        })),
      );

      await db.insert(payouts).values({
        vendorId,
        subOrderId: sub.id,
        amountCents: totals.payoutCents,
        commissionCents: totals.commissionCents,
        status: "pending",
        createdAt: opts.createdAt,
      });
    }

    await db
      .update(orders)
      .set({ subtotalCents: orderSubtotal, totalCents: orderSubtotal })
      .where(sql`${orders.id} = ${order.id}`);
  }

  // Order 1: two products from two different vendors -> 2 sub-orders (AC-01).
  await createOrder({
    number: nextOrderNo(),
    createdAt: daysAgo(6),
    lines: [
      { productSlug: "kalung-bulan-emas", quantity: 1 }, // Atelier
      { productSlug: "mangkuk-stoneware-oat", quantity: 2 }, // Bima
    ],
  });

  // Order 2: single vendor, two items.
  await createOrder({
    number: nextOrderNo(),
    createdAt: daysAgo(2),
    lines: [
      { productSlug: "cangkir-kopi-terra", quantity: 4 },
      { productSlug: "piring-dinar", quantity: 1 },
    ],
  });

  /* ------------------------------- audit --------------------------------- */
  await db.insert(auditLogs).values([
    { actorId: admin.id, action: "vendor.approved", entityType: "vendor", entityId: atelier.id, metadata: { to: "active" } },
    { actorId: admin.id, action: "vendor.approved", entityType: "vendor", entityId: ceramics.id, metadata: { to: "active" } },
    { actorId: vendorUsers[2].id, action: "vendor.applied", entityType: "vendor", entityId: loom.id, metadata: { to: "pending" } },
  ]);

  console.log(
    `Seeded: ${productRows.length} products, 3 vendors, 2 orders, demo password "${DEMO_PASSWORD}".`,
  );
  console.log("Demo logins: admin@lumora.test · buyer@lumora.test · vendor.atelier@lumora.test");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });

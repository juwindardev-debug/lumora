/**
 * M5 verification: platform stats, category CRUD (delete -> product.categoryId null),
 * top vendors. Run: tsx scripts/verify-m5.ts
 */
import "dotenv/config";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import { categories, orders, products, subOrders, vendors } from "../src/lib/db/schema";
import { platformStats, topVendors, listAllOrders } from "../src/lib/services/admin";
import {
  createCategory,
  renameCategory,
  deleteCategory,
  uniqueCategorySlug,
  listCategoriesWithCounts,
} from "../src/lib/services/categories";

async function main() {
  // 1) platformStats cross-check against direct SQL.
  const stats = await platformStats();
  const [agg] = await db
    .select({
      gmv: sql<number>`coalesce(sum(${subOrders.subtotalCents}),0)::int`,
      commission: sql<number>`coalesce(sum(${subOrders.commissionCents}),0)::int`,
    })
    .from(subOrders)
    .where(ne(subOrders.status, "cancelled"));
  const [oc] = await db.select({ n: sql<number>`count(*)::int` }).from(orders);
  console.log("=== platform stats ===");
  console.log(`GMV matches SQL: ${stats.gmv} == ${agg.gmv}`, stats.gmv === agg.gmv ? "OK" : "FAIL");
  console.log(`commission matches SQL:`, stats.commission === agg.commission ? "OK" : "FAIL");
  console.log(`orders count matches:`, stats.orders === oc.n ? "OK" : "FAIL");
  console.log(`vendor counts: total=${stats.vendors.total} active=${stats.vendors.active} pending=${stats.vendors.pending}`, stats.vendors.total >= 3 ? "OK" : "FAIL");

  // 2) listAllOrders returns rows + subOrderCount.
  const all = await listAllOrders();
  console.log("\n=== orders monitor ===");
  console.log(`listAllOrders rows = ${all.length}, each has subOrderCount:`, all.every((o) => o.subOrderCount >= 0) ? "OK" : "FAIL");

  // 3) topVendors ordering (desc GMV).
  const top = await topVendors(5);
  const sorted = [...top].every((v, i, a) => i === 0 || a[i - 1].gmv >= v.gmv);
  console.log("\n=== top vendors ===");
  console.log(`desc by GMV:`, sorted ? "OK" : "FAIL", top.map((v) => `${v.name}:${v.gmv}`).join(", "));

  // 4) Category CRUD + delete -> product.categoryId null.
  const [bima] = await db.select().from(vendors).where(eq(vendors.slug, "bima-keramik")).limit(1);
  const slug = await uniqueCategorySlug("uji-kategori-m5");
  const cat = await createCategory("Uji Kategori M5", slug);
  const [prod] = await db
    .insert(products)
    .values({ vendorId: bima.id, categoryId: cat.id, name: "Produk Uji Kategori", slug: "produk-uji-kategori-m5", priceCents: 1000, stock: 1 })
    .returning({ id: products.id });

  const withCount = await listCategoriesWithCounts();
  const catRow = withCount.find((c) => c.id === cat.id);
  console.log("\n=== category CRUD ===");
  console.log(`created category with product count 1:`, catRow?.productCount === 1 ? "OK" : "FAIL");

  const renamed = await renameCategory(cat.id, "Uji Kategori M5 (edit)", (await uniqueCategorySlug("uji-kategori-m5-edit", cat.id)));
  console.log(`renamed:`, renamed ? "OK" : "FAIL");

  await deleteCategory(cat.id);
  const [prodAfter] = await db.select({ categoryId: products.categoryId }).from(products).where(eq(products.id, prod.id)).limit(1);
  const [catAfter] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, cat.id)).limit(1);
  console.log(`category deleted:`, !catAfter ? "OK" : "FAIL");
  console.log(`product.categoryId set null on delete:`, prodAfter?.categoryId === null ? "OK" : "FAIL");

  // cleanup temp product
  await db.delete(products).where(eq(products.id, prod.id));
  console.log("cleanup temp product: OK");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });

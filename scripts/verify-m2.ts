/**
 * M2 verification: vendor product CRUD + ownership scoping (AC-03).
 * Run: tsx scripts/verify-m2.ts
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import { products, vendors } from "../src/lib/db/schema";
import {
  createVendorProduct,
  deleteVendorProduct,
  getVendorProduct,
  setVendorProductActive,
  uniqueProductSlug,
  updateVendorProduct,
} from "../src/lib/services/vendor-products";
import { listProducts } from "../src/lib/services/catalog";
import { parseCatalogParams } from "../src/lib/domain/catalog";

async function main() {
  const [atelier] = await db.select().from(vendors).where(eq(vendors.slug, "atelier-senja")).limit(1);
  const [bima] = await db.select().from(vendors).where(eq(vendors.slug, "bima-keramik")).limit(1);
  if (!atelier || !bima) throw new Error("seed vendors missing");

  // 1) Create a product as Bima.
  const slug = await uniqueProductSlug(bima.id, "uji-ownership-produk");
  const created = await createVendorProduct(
    bima.id,
    { name: "Produk Uji Ownership", description: "tes", priceCents: 12_300, stock: 3, categoryId: null, imageUrl: null },
    slug,
  );
  console.log("1) created product for Bima:", created.slug);

  // 2) Bima CAN read/update its own product.
  const own = await getVendorProduct(bima.id, created.id);
  console.log("2) Bima reads own product:", own ? "OK" : "FAIL");
  const updated = await updateVendorProduct(bima.id, created.id, {
    name: "Produk Uji Ownership (edit)",
    description: "tes2",
    priceCents: 15_000,
    stock: 9,
    categoryId: null,
    imageUrl: null,
  });
  console.log("   Bima updates own product:", updated ? "OK" : "FAIL");

  // 3) Atelier (different vendor) CANNOT read/update/delete Bima's product.
  const crossRead = await getVendorProduct(atelier.id, created.id);
  const crossUpdate = await updateVendorProduct(atelier.id, created.id, {
    name: "HACK", description: null, priceCents: 1, stock: 0, categoryId: null, imageUrl: null,
  });
  const crossToggle = await setVendorProductActive(atelier.id, created.id, false);
  const crossDelete = await deleteVendorProduct(atelier.id, created.id);
  console.log("3) Atelier cross-read  ->", crossRead === null ? "BLOCKED (ok)" : "LEAK (bad)");
  console.log("   Atelier cross-update->", crossUpdate === null ? "BLOCKED (ok)" : "LEAK (bad)");
  console.log("   Atelier cross-toggle->", crossToggle === null ? "BLOCKED (ok)" : "LEAK (bad)");
  console.log("   Atelier cross-delete->", crossDelete === null ? "BLOCKED (ok)" : "LEAK (bad)");

  // 4) Product still exists and reflects Bima's edit.
  const still = await getVendorProduct(bima.id, created.id);
  console.log("4) product intact after cross-vendor attempts:", still && still.name === "Produk Uji Ownership (edit)" ? "OK" : "FAIL");

  // 5) Catalog listing includes active products from active vendors only.
  const cat = await listProducts(parseCatalogParams({ q: "Uji Ownership" }));
  console.log("5) catalog search finds it:", cat.items.some((p) => p.id === created.id) ? "OK" : "FAIL");

  // 6) Clean up (delete own product as Bima).
  const del = await deleteVendorProduct(bima.id, created.id);
  console.log("6) cleanup delete own product:", del ? "OK" : "FAIL");

  // Guard: confirm row is gone.
  const gone = await db.select({ id: products.id }).from(products).where(eq(products.id, created.id));
  console.log("   row removed:", gone.length === 0 ? "OK" : "FAIL");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });

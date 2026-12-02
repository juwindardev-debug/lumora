/**
 * Catalog service (server-only). Read queries for the storefront:
 * product listing with filter/search/sort/pagination + rating aggregates,
 * product detail, categories, and vendor store pages.
 */
import { and, asc, desc, eq, gte, ilike, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, productImages, products, reviews, users, vendors } from "@/lib/db/schema";
import { pageCount, type CatalogParams } from "@/lib/domain/catalog";

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string | null;
  vendorName: string;
  vendorSlug: string;
  categoryName: string | null;
  categorySlug: string | null;
  ratingAvg: number;
  ratingCount: number;
  createdAt: Date;
}

// Reusable rating aggregate subquery.
function ratingSub() {
  return db
    .select({
      productId: reviews.productId,
      avg: sql<number>`avg(${reviews.rating})`.as("avg_rating"),
      cnt: sql<number>`count(*)`.as("rating_count"),
    })
    .from(reviews)
    .groupBy(reviews.productId)
    .as("r");
}

export interface CatalogResult {
  items: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listProducts(params: CatalogParams): Promise<CatalogResult> {
  const r = ratingSub();

  const conditions = [eq(products.isActive, true), eq(vendors.status, "active")];
  if (params.q) conditions.push(ilike(products.name, `%${params.q}%`));
  if (params.category) conditions.push(eq(categories.slug, params.category));
  if (params.minPriceCents != null) conditions.push(gte(products.priceCents, params.minPriceCents));
  if (params.maxPriceCents != null) conditions.push(lte(products.priceCents, params.maxPriceCents));
  if (params.minRating != null) {
    conditions.push(sql`coalesce(${r.avg}, 0) >= ${params.minRating}`);
  }
  const where = and(...conditions);

  const orderBy = (() => {
    switch (params.sort) {
      case "price-asc":
        return asc(products.priceCents);
      case "price-desc":
        return desc(products.priceCents);
      case "rating":
        return desc(sql`coalesce(${r.avg}, 0)`);
      case "name":
        return asc(products.name);
      default:
        return desc(products.createdAt);
    }
  })();

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      imageUrl: products.imageUrl,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      categoryName: categories.name,
      categorySlug: categories.slug,
      ratingAvg: sql<number>`coalesce(${r.avg}, 0)::float`,
      ratingCount: sql<number>`coalesce(${r.cnt}, 0)::int`,
      createdAt: products.createdAt,
    })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(r, eq(r.productId, products.id))
    .where(where)
    .orderBy(orderBy)
    .limit(params.pageSize)
    .offset((params.page - 1) * params.pageSize);

  const [countRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(r, eq(r.productId, products.id))
    .where(where);

  const total = countRow?.n ?? 0;
  return {
    items: rows,
    total,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: pageCount(total, params.pageSize),
  };
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorDescription: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  images: { id: string; url: string }[];
  ratingAvg: number;
  ratingCount: number;
  reviews: {
    id: string;
    rating: number;
    body: string | null;
    authorName: string;
    createdAt: Date;
  }[];
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const [p] = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      description: products.description,
      priceCents: products.priceCents,
      stock: products.stock,
      imageUrl: products.imageUrl,
      isActive: products.isActive,
      vendorId: vendors.id,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      vendorDescription: vendors.description,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.slug, slug))
    .limit(1);

  if (!p) return null;

  const [images, reviewRows, agg] = await Promise.all([
    db
      .select({ id: productImages.id, url: productImages.url })
      .from(productImages)
      .where(eq(productImages.productId, p.id))
      .orderBy(asc(productImages.position)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        body: reviews.body,
        authorName: users.name,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(eq(reviews.productId, p.id))
      .orderBy(desc(reviews.createdAt)),
    db
      .select({
        avg: sql<number>`coalesce(avg(${reviews.rating}),0)::float`,
        cnt: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(eq(reviews.productId, p.id)),
  ]);

  return {
    ...p,
    images,
    ratingAvg: agg[0]?.avg ?? 0,
    ratingCount: agg[0]?.cnt ?? 0,
    reviews: reviewRows,
  };
}

export interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export async function listCategories(): Promise<CategoryWithCount[]> {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(categories)
    .leftJoin(products, and(eq(products.categoryId, categories.id), eq(products.isActive, true)))
    .groupBy(categories.id, categories.name, categories.slug)
    .orderBy(asc(categories.name));
}

export interface VendorStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  status: string;
  products: ProductListItem[];
}

export async function getVendorStore(slug: string): Promise<VendorStore | null> {
  const [v] = await db
    .select({
      id: vendors.id,
      name: vendors.name,
      slug: vendors.slug,
      description: vendors.description,
      logoUrl: vendors.logoUrl,
      status: vendors.status,
    })
    .from(vendors)
    .where(eq(vendors.slug, slug))
    .limit(1);
  if (!v) return null;

  const r = ratingSub();
  const items = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      imageUrl: products.imageUrl,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      categoryName: categories.name,
      categorySlug: categories.slug,
      ratingAvg: sql<number>`coalesce(${r.avg}, 0)::float`,
      ratingCount: sql<number>`coalesce(${r.cnt}, 0)::int`,
      createdAt: products.createdAt,
    })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(r, eq(r.productId, products.id))
    .where(and(eq(products.vendorId, v.id), eq(products.isActive, true)))
    .orderBy(desc(products.createdAt));

  return { ...v, products: items };
}

/** Lightweight product search for the command palette (name match, active only). */
export async function searchProducts(term: string, limit = 6) {
  const q = term.trim();
  if (!q) return [];
  return db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      vendorName: vendors.name,
    })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(and(eq(products.isActive, true), eq(vendors.status, "active"), ilike(products.name, `%${q}%`)))
    .limit(limit);
}

export interface FeaturedVendor {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  productCount: number;
}

/** Active vendors with product counts, ordered by catalogue size. */
export async function listFeaturedVendors(limit = 4): Promise<FeaturedVendor[]> {
  return db
    .select({
      id: vendors.id,
      name: vendors.name,
      slug: vendors.slug,
      description: vendors.description,
      logoUrl: vendors.logoUrl,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(vendors)
    .leftJoin(products, and(eq(products.vendorId, vendors.id), eq(products.isActive, true)))
    .where(eq(vendors.status, "active"))
    .groupBy(vendors.id, vendors.name, vendors.slug, vendors.description, vendors.logoUrl)
    .orderBy(desc(sql`count(${products.id})`))
    .limit(limit);
}

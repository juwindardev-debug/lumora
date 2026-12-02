/**
 * Lumora — catalog query helpers (pure, testable, no DB).
 *
 * Parses/validates URL search params into a normalized filter object and maps
 * sort keys to SQL-friendly descriptors. Keeping this pure means the filtering
 * rules are unit-tested independently of the database.
 */

export const CATALOG_SORTS = ["newest", "price-asc", "price-desc", "rating", "name"] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

export function isCatalogSort(value: unknown): value is CatalogSort {
  return typeof value === "string" && (CATALOG_SORTS as readonly string[]).includes(value);
}

export const PAGE_SIZE = 12;

export interface CatalogParams {
  q: string;
  category: string | null;
  minPriceCents: number | null;
  maxPriceCents: number | null;
  minRating: number | null;
  sort: CatalogSort;
  page: number;
  pageSize: number;
}

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function toIntOrNull(v: string | undefined): number | null {
  if (v == null || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/** Parse URL search params into a normalized, safe catalog filter object. */
export function parseCatalogParams(raw: RawParams): CatalogParams {
  const q = (first(raw.q) ?? "").trim().slice(0, 100);
  const category = (first(raw.category) ?? "").trim() || null;

  let minPriceCents = toIntOrNull(first(raw.minPrice));
  let maxPriceCents = toIntOrNull(first(raw.maxPrice));
  if (minPriceCents != null && minPriceCents < 0) minPriceCents = 0;
  if (maxPriceCents != null && maxPriceCents < 0) maxPriceCents = null;
  // Swap if the range is inverted.
  if (minPriceCents != null && maxPriceCents != null && minPriceCents > maxPriceCents) {
    [minPriceCents, maxPriceCents] = [maxPriceCents, minPriceCents];
  }

  let minRating = toIntOrNull(first(raw.minRating));
  if (minRating != null && (minRating < 1 || minRating > 5)) minRating = null;

  const sortRaw = first(raw.sort);
  const sort: CatalogSort = isCatalogSort(sortRaw) ? sortRaw : "newest";

  const pageRaw = toIntOrNull(first(raw.page));
  const page = pageRaw != null && pageRaw > 0 ? pageRaw : 1;

  return { q, category, minPriceCents, maxPriceCents, minRating, sort, page, pageSize: PAGE_SIZE };
}

/** Build a querystring from the params (dropping defaults/empties). */
export function catalogParamsToQuery(p: Partial<CatalogParams>): string {
  const sp = new URLSearchParams();
  if (p.q) sp.set("q", p.q);
  if (p.category) sp.set("category", p.category);
  if (p.minPriceCents != null) sp.set("minPrice", String(p.minPriceCents));
  if (p.maxPriceCents != null) sp.set("maxPrice", String(p.maxPriceCents));
  if (p.minRating != null) sp.set("minRating", String(p.minRating));
  if (p.sort && p.sort !== "newest") sp.set("sort", p.sort);
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  return sp.toString();
}

/** Number of pages given a total item count. */
export function pageCount(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

import { describe, it, expect } from "vitest";
import {
  parseCatalogParams,
  catalogParamsToQuery,
  pageCount,
  isCatalogSort,
  PAGE_SIZE,
} from "@/lib/domain/catalog";

describe("parseCatalogParams", () => {
  it("defaults: newest sort, page 1, no filters", () => {
    const p = parseCatalogParams({});
    expect(p).toMatchObject({
      q: "",
      category: null,
      minPriceCents: null,
      maxPriceCents: null,
      minRating: null,
      sort: "newest",
      page: 1,
      pageSize: PAGE_SIZE,
    });
  });

  it("trims search and keeps a category", () => {
    const p = parseCatalogParams({ q: "  lampu  ", category: "pencahayaan" });
    expect(p.q).toBe("lampu");
    expect(p.category).toBe("pencahayaan");
  });

  it("parses price range and swaps when inverted", () => {
    const p = parseCatalogParams({ minPrice: "500000", maxPrice: "100000" });
    expect(p.minPriceCents).toBe(100000);
    expect(p.maxPriceCents).toBe(500000);
  });

  it("ignores invalid sort and clamps rating", () => {
    const p = parseCatalogParams({ sort: "bogus", minRating: "9" });
    expect(p.sort).toBe("newest");
    expect(p.minRating).toBeNull();
  });

  it("keeps a valid rating and page", () => {
    const p = parseCatalogParams({ minRating: "4", page: "3" });
    expect(p.minRating).toBe(4);
    expect(p.page).toBe(3);
  });

  it("rejects non-positive page", () => {
    expect(parseCatalogParams({ page: "0" }).page).toBe(1);
    expect(parseCatalogParams({ page: "-2" }).page).toBe(1);
  });

  it("takes the first value when a param is an array", () => {
    const p = parseCatalogParams({ q: ["first", "second"] });
    expect(p.q).toBe("first");
  });
});

describe("catalogParamsToQuery", () => {
  it("omits defaults/empties and encodes set values", () => {
    expect(catalogParamsToQuery({ q: "emas", category: "perhiasan", sort: "newest", page: 1 })).toBe(
      "q=emas&category=perhiasan",
    );
  });
  it("includes non-default sort and page", () => {
    expect(catalogParamsToQuery({ sort: "price-asc", page: 2 })).toBe("sort=price-asc&page=2");
  });
});

describe("pageCount", () => {
  it("computes at least 1 page", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(PAGE_SIZE)).toBe(1);
    expect(pageCount(PAGE_SIZE + 1)).toBe(2);
    expect(pageCount(PAGE_SIZE * 3)).toBe(3);
  });
});

describe("isCatalogSort", () => {
  it("narrows valid sorts", () => {
    expect(isCatalogSort("price-desc")).toBe(true);
    expect(isCatalogSort("nope")).toBe(false);
    expect(isCatalogSort(undefined)).toBe(false);
  });
});

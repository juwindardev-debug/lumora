import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").slice(0, 100);
  if (!q.trim()) return NextResponse.json({ items: [] });

  const items = await searchProducts(q, 6);
  return NextResponse.json({
    items: items.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      priceCents: p.priceCents,
      vendorName: p.vendorName,
    })),
  });
}

import { desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, vendors } from "@/lib/db/schema";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VendorActions } from "./vendor-actions";

export const metadata = { title: "Kelola Vendor" };

function tone(status: string) {
  return status === "active" ? "success" : status === "suspended" ? "danger" : "warning";
}

export default async function AdminVendorsPage() {
  await requireRole("admin");

  const rows = await db
    .select({
      id: vendors.id,
      name: vendors.name,
      slug: vendors.slug,
      status: vendors.status,
      commissionBps: vendors.commissionBps,
      ownerEmail: users.email,
      createdAt: vendors.createdAt,
    })
    .from(vendors)
    .innerJoin(users, eq(users.id, vendors.userId))
    .orderBy(desc(vendors.createdAt));

  return (
    <div>
      <PageHeader
        title="Vendor"
        description="Setujui atau tangguhkan toko. Menyetujui toko mengaktifkan akses dasbor vendor bagi pemiliknya."
      />
      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">Toko</th>
                <th className="px-4 py-3 font-medium">Pemilik</th>
                <th className="px-4 py-3 font-medium">Komisi</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-fg">{v.name}</div>
                    <div className="text-xs text-muted">/{v.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{v.ownerEmail}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">{(v.commissionBps / 100).toFixed(0)}%</td>
                  <td className="px-4 py-3">
                    <Badge tone={tone(v.status)}>{v.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <VendorActions vendorId={v.id} status={v.status} />
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">
                    Belum ada vendor.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

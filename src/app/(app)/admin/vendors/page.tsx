import { desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, vendors } from "@/lib/db/schema";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VendorActions } from "./vendor-actions";

export const metadata = { title: "Vendors" };

function tone(status: string) {
  return status === "active" ? "success" : status === "suspended" ? "danger" : "warning";
}

export default async function AdminVendorsPage() {
  const t = await getTranslations("adminApp");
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
      <PageHeader title={t("vendorsTitle")} description={t("vendorsDesc")} />
      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">{t("colStore")}</th>
                <th className="px-4 py-3 font-medium">{t("colOwner")}</th>
                <th className="px-4 py-3 font-medium">{t("colCommission")}</th>
                <th className="px-4 py-3 font-medium">{t("colStatus")}</th>
                <th className="px-4 py-3 font-medium">{t("colActions")}</th>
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
                    {t("emptyVendors")}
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

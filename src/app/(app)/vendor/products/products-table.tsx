"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { toast } from "sonner";
import { Pencil, Trash2, Plus } from "lucide-react";
import { formatIDR } from "@/lib/domain/money";
import type { VendorProductRow } from "@/lib/services/vendor-products";
import { toggleProductActiveAction, deleteProductAction } from "@/lib/actions/products";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

const col = createColumnHelper<VendorProductRow>();

export function ProductsTable({ rows }: { rows: VendorProductRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<VendorProductRow | null>(null);

  const toggle = (row: VendorProductRow) =>
    startTransition(async () => {
      const res = await toggleProductActiveAction(row.id, !row.isActive);
      if (res?.error) toast.error(res.error);
      else toast.success(res?.success ?? "Diperbarui");
      router.refresh();
    });

  const confirmDelete = () => {
    if (!toDelete) return;
    const target = toDelete;
    startTransition(async () => {
      const res = await deleteProductAction(target.id);
      if (res?.error) toast.error(res.error);
      else toast.success(res?.success ?? "Dihapus");
      setToDelete(null);
      router.refresh();
    });
  };

  const columns = useMemo(
    () => [
      col.accessor("name", {
        header: "Produk",
        cell: (info) => (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-surface-2">
              {info.row.original.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={info.row.original.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div>
              <div className="font-medium text-fg">{info.getValue()}</div>
              <div className="text-xs text-muted">/{info.row.original.slug}</div>
            </div>
          </div>
        ),
      }),
      col.accessor("categoryName", {
        header: "Kategori",
        cell: (info) => <span className="text-muted">{info.getValue() ?? "—"}</span>,
      }),
      col.accessor("priceCents", {
        header: "Harga",
        cell: (info) => <span className="tabular-nums text-fg">{formatIDR(info.getValue())}</span>,
      }),
      col.accessor("stock", {
        header: "Stok",
        cell: (info) => <span className="tabular-nums text-muted">{info.getValue()}</span>,
      }),
      col.accessor("isActive", {
        header: "Status",
        cell: (info) =>
          info.getValue() ? <Badge tone="success">Aktif</Badge> : <Badge tone="neutral">Nonaktif</Badge>,
      }),
      col.display({
        id: "actions",
        header: "",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() => toggle(row)}
                title={row.isActive ? "Nonaktifkan" : "Aktifkan"}
              >
                {row.isActive ? "Nonaktifkan" : "Aktifkan"}
              </Button>
              <Link
                href={`/vendor/products/${row.id}/edit`}
                className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-fg"
                aria-label={`Edit ${row.name}`}
              >
                <Pencil className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setToDelete(row)}
                className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                aria-label={`Hapus ${row.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      }),
    ],
    [pending], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Link
          href="/vendor/products/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-sm font-medium text-gold-foreground hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Produk Baru
        </Link>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                {hg.headers.map((h) => (
                  <th key={h.id} className="px-4 py-3 font-medium">
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-muted">
                  Belum ada produk. Klik “Produk Baru” untuk menambah.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((r) => (
                <tr key={r.id} className="border-b border-border/60 last:border-0">
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id} className="px-4 py-3 align-middle">
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogTitle>Hapus produk?</DialogTitle>
          <DialogDescription>
            “{toDelete?.name}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" size="sm">
                Batal
              </Button>
            </DialogClose>
            <Button variant="danger" size="sm" onClick={confirmDelete} disabled={pending}>
              Hapus
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

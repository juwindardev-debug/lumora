"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  createCategoryAction,
  renameCategoryAction,
  deleteCategoryAction,
} from "@/lib/actions/categories";
import type { ActionResult } from "@/lib/actions/types";
import type { CategoryRow } from "@/lib/services/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

function AddCategoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [state, action] = useActionState<ActionResult, FormData>(createCategoryAction, undefined);
  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      onOpenChange(false);
      router.refresh();
    }
  }, [state, router, onOpenChange]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Kategori Baru</DialogTitle>
        <DialogDescription>Tambahkan kategori katalog baru.</DialogDescription>
        <form action={action} className="mt-4 space-y-4">
          <FormMessage error={state?.error} />
          <Field label="Nama kategori" htmlFor="add-name">
            <Input id="add-name" name="name" required placeholder="mis. Pencahayaan" />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" size="sm" type="button">
                Batal
              </Button>
            </DialogClose>
            <SubmitButton size="sm" pendingText="Menyimpan…">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditCategoryDialog({ category, onClose }: { category: CategoryRow; onClose: () => void }) {
  const router = useRouter();
  const [state, action] = useActionState<ActionResult, FormData>(
    renameCategoryAction.bind(null, category.id),
    undefined,
  );
  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      onClose();
      router.refresh();
    }
  }, [state, router, onClose]);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>Edit Kategori</DialogTitle>
        <form action={action} className="mt-4 space-y-4">
          <FormMessage error={state?.error} />
          <Field label="Nama kategori" htmlFor="edit-name">
            <Input id="edit-name" name="name" required defaultValue={category.name} />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" size="sm" type="button">
                Batal
              </Button>
            </DialogClose>
            <SubmitButton size="sm" pendingText="Menyimpan…">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CategoriesManager({ rows }: { rows: CategoryRow[] }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CategoryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [pending, startTransition] = useTransition();

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const res = await deleteCategoryAction(target.id);
      if (res?.error) toast.error(res.error);
      else toast.success(res?.success ?? "Dihapus");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setAddOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" /> Kategori Baru
        </Button>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-medium">Nama</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Produk</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted">
                  Belum ada kategori.
                </td>
              </tr>
            ) : (
              rows.map((c) => (
                <tr key={c.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3 font-medium text-fg">{c.name}</td>
                  <td className="px-4 py-3 text-muted">/{c.slug}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">{c.productCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditTarget(c)}
                        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-fg"
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                        aria-label={`Hapus ${c.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddCategoryDialog open={addOpen} onOpenChange={setAddOpen} />
      {editTarget ? (
        <EditCategoryDialog key={editTarget.id} category={editTarget} onClose={() => setEditTarget(null)} />
      ) : null}

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogTitle>Hapus kategori?</DialogTitle>
          <DialogDescription>
            “{deleteTarget?.name}” akan dihapus. Produk terkait tetap ada namun tanpa kategori.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" size="sm" type="button">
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

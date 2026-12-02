"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Minus, Plus, Trash2 } from "lucide-react";
import { setCartQtyAction, removeFromCartAction } from "@/lib/actions/cart";

export function QtyControl({
  productId,
  quantity,
  max,
}: {
  productId: string;
  quantity: number;
  max: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const set = (q: number) =>
    startTransition(async () => {
      const res = await setCartQtyAction(productId, q);
      if (res?.error) toast.error(res.error);
      router.refresh();
    });

  const remove = () =>
    startTransition(async () => {
      await removeFromCartAction(productId);
      toast.success("Item dihapus.");
      router.refresh();
    });

  return (
    <div className="flex items-center gap-3">
      <div className="inline-flex items-center rounded-full border border-border-strong">
        <button
          type="button"
          onClick={() => set(quantity - 1)}
          disabled={pending || quantity <= 1}
          className="grid h-8 w-8 place-items-center rounded-l-full text-fg hover:bg-surface disabled:opacity-40"
          aria-label="Kurangi"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-8 text-center text-sm tabular-nums">{quantity}</span>
        <button
          type="button"
          onClick={() => set(quantity + 1)}
          disabled={pending || quantity >= max}
          className="grid h-8 w-8 place-items-center rounded-r-full text-fg hover:bg-surface disabled:opacity-40"
          aria-label="Tambah"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
        aria-label="Hapus item"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

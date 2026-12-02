"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { removeWishlistAction } from "@/lib/actions/wishlist";

export function WishlistRemove({ productId }: { productId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await removeWishlistAction(productId);
          if (res?.error) toast.error(res.error);
          else toast.success(res?.success ?? "Dihapus.");
          router.refresh();
        })
      }
      className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-50"
      aria-label="Hapus dari wishlist"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

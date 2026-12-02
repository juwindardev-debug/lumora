"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Heart } from "lucide-react";
import { toggleWishlistAction } from "@/lib/actions/wishlist";
import { cn } from "@/lib/utils";

export function WishlistButton({
  productId,
  initial,
  isLoggedIn,
  className,
}: {
  productId: string;
  initial: boolean;
  isLoggedIn: boolean;
  className?: string;
}) {
  const t = useTranslations("product");
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, startTransition] = useTransition();

  const onClick = () => {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=/product`);
      return;
    }
    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (res?.error) toast.error(res.error);
      else {
        setOn((v) => !v);
        toast.success(res?.success ?? t("saved"));
      }
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={on}
      aria-label={on ? t("saved") : t("wishlist")}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-medium transition-colors disabled:opacity-50",
        on ? "border-danger/40 bg-danger/10 text-danger" : "border-border-strong text-fg hover:border-gold/50 hover:text-gold",
        className,
      )}
    >
      <Heart className="h-4 w-4" fill={on ? "currentColor" : "none"} />
      {on ? t("saved") : t("wishlist")}
    </button>
  );
}

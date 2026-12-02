"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ShoppingBag, Check } from "lucide-react";
import { addToCartAction } from "@/lib/actions/cart";

export function AddToCartButton({
  productId,
  inStock,
  isLoggedIn,
}: {
  productId: string;
  inStock: boolean;
  isLoggedIn: boolean;
}) {
  const t = useTranslations("product");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  const onClick = () => {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=/product`);
      return;
    }
    startTransition(async () => {
      const res = await addToCartAction(productId, 1);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(res?.success ?? t("added"));
        setDone(true);
        setTimeout(() => setDone(false), 1500);
        router.refresh();
      }
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!inStock || pending}
      className="w-full rounded-full bg-gold px-6 py-3 text-sm font-medium text-gold-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="inline-flex items-center justify-center gap-2">
        {done ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
        {!inStock ? t("outOfStock") : pending ? t("adding") : done ? t("added") : t("addToCart")}
      </span>
    </button>
  );
}

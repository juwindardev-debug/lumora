"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { createReviewAction } from "@/lib/actions/reviews";
import type { ActionResult } from "@/lib/actions/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function ReviewDialog({ productId, productName }: { productId: string; productName: string }) {
  const t = useTranslations("orders");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action] = useActionState<ActionResult, FormData>(createReviewAction, undefined);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      setOpen(false);
      setRating(0);
      router.refresh();
    }
  }, [state, router]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-gold/50 px-3 py-1 text-xs font-medium text-gold hover:bg-gold/10">
        {t("giveReview")}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{t("reviewTitle", { name: productName })}</DialogTitle>
          <DialogDescription>{t("reviewSubtitle")}</DialogDescription>
          <form action={action} className="mt-4 space-y-4">
            <FormMessage error={state?.error} />
            <input type="hidden" name="productId" value={productId} />
            <input type="hidden" name="rating" value={rating} />

            <Field label={t("rating")} htmlFor="rating-stars">
              <div id="rating-stars" className="flex items-center gap-1" role="radiogroup" aria-label={t("rating")}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)} role="radio" aria-checked={rating === n} aria-label={`${n}`} className="p-0.5">
                    <Star className={cn("h-7 w-7 transition-colors", n <= rating ? "text-gold" : "text-border-strong")} fill={n <= rating ? "currentColor" : "none"} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t("reviewBody")} htmlFor="review-body">
              <Textarea id="review-body" name="body" placeholder={t("reviewPlaceholder")} />
            </Field>

            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="secondary" size="sm" type="button">
                  ✕
                </Button>
              </DialogClose>
              <SubmitButton size="sm" pendingText={t("sending")} disabled={rating < 1}>
                {t("sendReview")}
              </SubmitButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useTranslation } from "react-i18next";
import { orderInputSchema } from "@shiba/shared";
import type { Product, RestaurantDetail } from "@/components/restaurant/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL } from "@/lib/format";
import { imageUrl } from "@/lib/image";
import { useCartStore, type CartItem } from "@/stores/cart";

const MAX_COMMENT = 140;
const MIN_QTY = 1;
const MAX_QTY = 30;

// Limits come from the item part of the order schema.
const itemFormSchema = orderInputSchema.shape.items.element.pick({
  quantity: true,
  comment: true,
});

type FormValues = z.input<typeof itemFormSchema>;

type Props = {
  restaurant: RestaurantDetail;
  product: Product | undefined;
  onClose: () => void;
};

export function ProductDialog({ restaurant, product, onClose }: Props) {
  const { t } = useTranslation();
  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="bg-surface-raised max-h-dvh gap-0 overflow-y-auto rounded-[28px] border-0 p-0 data-[state=open]:slide-in-from-bottom-6 data-[state=open]:zoom-in-97 sm:max-w-[560px]"
      >
        {product && (
          <ProductForm
            key={product.id}
            restaurant={restaurant}
            product={product}
            onCancel={onClose}
            onDone={() => {
              onClose();
              showAddedToast(t("product.added"));
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** "Added to cart": an ink pill at the bottom centre (canvas `.toast`). */
function showAddedToast(message: string) {
  toast.custom(
    () => (
      <div className="flex w-full justify-center">
        <p className="bg-ink text-surface m-0 rounded-full px-6 py-3 font-bold shadow-[var(--shadow-lift)]">
          {message}
        </p>
      </div>
    ),
    { position: "bottom-center", duration: 1800 },
  );
}

function ProductForm({
  restaurant,
  product,
  onCancel,
  onDone,
}: {
  restaurant: RestaurantDetail;
  product: Product;
  onCancel: () => void;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation();
  const addItem = useCartStore((s) => s.addItem);
  const replaceWith = useCartStore((s) => s.replaceWith);
  const currentRestaurant = useCartStore((s) => s.restaurant);
  const [pending, setPending] = useState<Omit<CartItem, "key"> | null>(null);

  const cartRestaurant = {
    id: restaurant.id,
    name: restaurant.name,
    deliveryFeeCents: restaurant.deliveryFeeCents,
  };

  const form = useForm({
    defaultValues: { quantity: 1, comment: "" } as FormValues,
    validators: { onChange: itemFormSchema },
    onSubmit: ({ value }) => {
      const comment = (value.comment ?? "").trim();
      const item: Omit<CartItem, "key"> = {
        productId: product.id,
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        image: product.image,
        quantity: value.quantity,
        ...(comment ? { comment } : {}),
      };
      if (addItem(cartRestaurant, item) === "needs_replace") {
        setPending(item);
        return;
      }
      onDone();
    },
  });

  return (
    <>
      <img
        src={imageUrl(product.image)}
        alt=""
        className="h-48 w-full object-cover sm:h-60"
      />
      <form
        noValidate
        className="grid gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="d text-[32px] leading-none font-normal break-words">
            {product.name}
          </DialogTitle>
          <DialogDescription className="text-ink-muted text-base">
            {product.description || t("product.description")}
          </DialogDescription>
        </DialogHeader>
        <form.Field name="quantity">
          {(field) => (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label id="product-quantity-label" className="text-base">
                {t("product.quantity")}
              </Label>
              <div
                role="group"
                aria-labelledby="product-quantity-label"
                className="border-border flex items-center gap-3 rounded-full border-2 p-1"
              >
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-11 active:scale-[.92]"
                  aria-label={t("product.decrease")}
                  disabled={field.state.value <= MIN_QTY}
                  onClick={() => field.handleChange(field.state.value - 1)}
                >
                  <Minus className="size-4" />
                </Button>
                <output
                  aria-live="polite"
                  className="num min-w-7 text-center text-lg font-bold"
                >
                  {field.state.value}
                </output>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-11 active:scale-[.92]"
                  aria-label={t("product.increase")}
                  disabled={field.state.value >= MAX_QTY}
                  onClick={() => field.handleChange(field.state.value + 1)}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </form.Field>
        <form.Field name="comment">
          {(field) => {
            const invalid = field.state.meta.errors.length > 0;
            return (
              <div className="grid gap-1.5">
                <Label htmlFor="product-comment">{t("product.comment")}</Label>
                <Textarea
                  id="product-comment"
                  className="bg-surface border-border min-h-22 rounded-[8px] border-2 text-base focus-visible:border-violet focus-visible:ring-0"
                  value={field.state.value ?? ""}
                  placeholder={t("product.commentPlaceholder")}
                  aria-invalid={invalid}
                  aria-describedby="product-comment-counter"
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <p
                  id="product-comment-counter"
                  className={
                    invalid
                      ? "text-destructive m-0 text-right text-sm"
                      : "text-muted-foreground m-0 text-right text-sm"
                  }
                >
                  {(field.state.value ?? "").length}/{MAX_COMMENT}
                </p>
                {invalid && (
                  <p role="alert" className="text-destructive text-sm">
                    {t("product.errors.comment")}
                  </p>
                )}
              </div>
            );
          }}
        </form.Field>
        <form.Subscribe selector={(s) => [s.values.quantity, s.canSubmit]}>
          {([quantity, canSubmit]) => (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="ink"
                size="lg"
                className="grow sm:grow-0"
                onClick={onCancel}
              >
                {t("product.cancel")}
              </Button>
              <Button
                type="submit"
                variant="shu"
                size="lg"
                disabled={!canSubmit}
                className="num grow sm:grow-0"
              >
                {t("product.addFor", {
                  price: formatBRL(
                    product.priceCents * Number(quantity),
                    i18n.language,
                  ),
                })}
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent
          showCloseButton={false}
          className="bg-surface-raised gap-5 rounded-[28px] border-0 p-6 sm:max-w-md"
        >
          <DialogHeader className="text-left">
            <DialogTitle className="d text-[26px] leading-[1.05] font-normal">
              {t("product.replaceTitle")}
            </DialogTitle>
            <DialogDescription className="text-ink-muted text-base break-words">
              {t("product.replaceBody", { name: currentRestaurant?.name })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-3">
            <Button variant="ink" size="lg" onClick={() => setPending(null)}>
              {t("product.cancel")}
            </Button>
            <Button
              variant="shu"
              size="lg"
              onClick={() => {
                if (pending) replaceWith(cartRestaurant, pending);
                setPending(null);
                onDone();
              }}
            >
              {t("product.replaceConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

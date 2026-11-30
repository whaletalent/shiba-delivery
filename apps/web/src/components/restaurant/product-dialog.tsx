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
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-md">
        {product && (
          <ProductForm
            key={product.id}
            restaurant={restaurant}
            product={product}
            onDone={() => {
              onClose();
              toast.success(t("product.added"));
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProductForm({
  restaurant,
  product,
  onDone,
}: {
  restaurant: RestaurantDetail;
  product: Product;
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
      <DialogHeader>
        <DialogTitle>{product.name}</DialogTitle>
        <DialogDescription>
          {product.description || t("product.description")}
        </DialogDescription>
      </DialogHeader>
      <img
        src={imageUrl(product.image)}
        alt=""
        className="h-40 w-full rounded-lg object-cover"
      />
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="quantity">
          {(field) => (
            <div className="flex items-center justify-between gap-3">
              <Label id="product-quantity-label">{t("product.quantity")}</Label>
              <div
                role="group"
                aria-labelledby="product-quantity-label"
                className="flex items-center gap-2"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8"
                  aria-label={t("product.decrease")}
                  disabled={field.state.value <= MIN_QTY}
                  onClick={() => field.handleChange(field.state.value - 1)}
                >
                  <Minus className="size-4" />
                </Button>
                <output
                  aria-live="polite"
                  className="w-8 text-center font-semibold"
                >
                  {field.state.value}
                </output>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8"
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
                      ? "text-destructive text-right text-sm"
                      : "text-muted-foreground text-right text-sm"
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
            <Button
              type="submit"
              disabled={!canSubmit}
              className="bg-brand hover:bg-brand/90 text-white"
            >
              {t("product.addFor", {
                price: formatBRL(
                  product.priceCents * Number(quantity),
                  i18n.language,
                ),
              })}
            </Button>
          )}
        </form.Subscribe>
      </form>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("product.replaceTitle")}</DialogTitle>
            <DialogDescription>
              {t("product.replaceBody", { name: currentRestaurant?.name })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              {t("product.cancel")}
            </Button>
            <Button
              className="bg-brand hover:bg-brand/90 text-white"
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

import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { orderInputSchema, type OrderInput } from "@shiba/shared";
import { AddressDialog } from "@/components/address/address-dialog";
import { CartSummary } from "@/components/cart/cart-summary";
import { DemoNotice } from "@/components/layout/demo-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, unwrap } from "@/lib/api";
import { maskPhone } from "@/lib/phone";
import { useAddressStore } from "@/stores/address";
import { useCartStore } from "@/stores/cart";
import { useMyOrdersStore } from "@/stores/my-orders";

const KNOWN_ERRORS = [
  "restaurant_closed",
  "product_not_in_restaurant",
  "rate_limited",
  "validation_error",
  "network_error",
];

const contactSchema = orderInputSchema.pick({
  customerName: true,
  phone: true,
});

export function CheckoutForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  const address = useAddressStore((s) => s.address);
  const addOrder = useMyOrdersStore((s) => s.add);
  const [dialogOpen, setDialogOpen] = useState(false);

  const order = useMutation({
    mutationFn: (body: OrderInput) => unwrap(api.orders.$post({ json: body })),
    onSuccess: ({ publicId }) => {
      if (restaurant) {
        addOrder({
          publicId,
          restaurantName: restaurant.name,
          createdAt: new Date().toISOString(),
        });
      }
      useCartStore.getState().clear();
      void navigate({ to: "/orders/$publicId", params: { publicId } });
    },
  });

  const form = useForm({
    defaultValues: { customerName: "", phone: "" },
    // Validate on submit first, then re-check on every change so errors
    // clear as soon as the field is fixed.
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: { onDynamic: contactSchema },
    onSubmit: ({ value }) => {
      if (order.isPending || !restaurant || !address) return;
      order.mutate({
        restaurantId: restaurant.id,
        customerName: value.customerName.trim(),
        phone: value.phone,
        address,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          ...(i.comment && { comment: i.comment }),
        })),
      });
    },
  });

  const code = order.error instanceof ApiError ? order.error.code : null;
  const errorKey =
    order.error && (code && KNOWN_ERRORS.includes(code) ? code : "generic");

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="customerName">
        {(field) => {
          const invalid = field.state.meta.errors.length > 0;
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="checkout-name">{t("checkout.name")}</Label>
              <Input
                id="checkout-name"
                autoComplete="name"
                maxLength={80}
                value={field.state.value}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? "checkout-name-error" : undefined}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {invalid && (
                <p
                  id="checkout-name-error"
                  className="text-destructive text-sm"
                >
                  {t("checkout.errors.name")}
                </p>
              )}
            </div>
          );
        }}
      </form.Field>
      <form.Field name="phone">
        {(field) => {
          const invalid = field.state.meta.errors.length > 0;
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="checkout-phone">{t("checkout.phone")}</Label>
              <Input
                id="checkout-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder={t("checkout.phonePlaceholder")}
                value={field.state.value}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? "checkout-phone-error" : undefined}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(maskPhone(e.target.value))}
              />
              {invalid && (
                <p
                  id="checkout-phone-error"
                  className="text-destructive text-sm"
                >
                  {t("checkout.errors.phone")}
                </p>
              )}
            </div>
          );
        }}
      </form.Field>

      <section className="flex items-start justify-between gap-3 rounded-lg border p-3">
        <div className="min-w-0 text-sm">
          <p className="text-muted-foreground">{t("checkout.deliverTo")}</p>
          {address ? (
            <>
              <p className="font-medium break-words">
                {address.street}, {address.number}
                {address.complement ? ` - ${address.complement}` : ""}
              </p>
              <p className="text-muted-foreground break-words">
                {address.neighborhood}, {address.city}/{address.state} -{" "}
                {address.cep}
              </p>
            </>
          ) : (
            <p className="font-medium">{t("checkout.addAddress")}</p>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDialogOpen(true)}
        >
          {t("checkout.edit")}
        </Button>
      </section>
      <AddressDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      <CartSummary />
      <DemoNotice />

      {errorKey && (
        <p role="alert" className="text-destructive text-sm">
          {t(`checkout.errors.${errorKey}`)}
        </p>
      )}
      <Button type="submit" size="lg" disabled={order.isPending || !address}>
        {order.isPending ? t("checkout.placing") : t("checkout.placeOrder")}
      </Button>
    </form>
  );
}

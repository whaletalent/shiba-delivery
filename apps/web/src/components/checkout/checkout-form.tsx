import { useState, type ComponentProps } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { orderInputSchema, type OrderInput } from "@shiba/shared";
import { AddressDialog } from "@/components/address/address-dialog";
import { restaurantQuery } from "@/api/queries";
import { CheckoutSummary } from "@/components/checkout/checkout-summary";
import { Stamp } from "@/components/common/stamp";
import { api, ApiError, unwrap } from "@/lib/api";
import { maskPhone } from "@/lib/phone";
import { useAddressStore } from "@/stores/address";
import { useCartStore } from "@/stores/cart";
import { useMyOrdersStore } from "@/stores/my-orders";
import "@/components/checkout/checkout.css";

const KNOWN_ERRORS = [
  "restaurant_closed",
  "product_not_in_restaurant",
  "rate_limited",
  "validation_error",
  "network_error",
];

const FORM_ID = "checkout-form";

const contactSchema = orderInputSchema.pick({
  customerName: true,
  phone: true,
});

/** Contact and address panels beside the order summary (canvas `.co`). */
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

  const detail = useQuery({
    ...restaurantQuery(restaurant?.id ?? 0),
    enabled: restaurant !== null,
  });
  const code = order.error instanceof ApiError ? order.error.code : null;
  const closed = detail.data?.open === false || code === "restaurant_closed";
  const errorKey =
    order.error &&
    !closed &&
    (code && KNOWN_ERRORS.includes(code) ? code : "generic");

  return (
    <div className="co__grid">
      <form
        id={FORM_ID}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <section className="panel" aria-labelledby="checkout-who">
          <h2 id="checkout-who">
            <Stamp>
              <span aria-hidden="true">一</span>
            </Stamp>
            {t("checkout.who")}
          </h2>
          <div className="fields">
            <form.Field name="customerName">
              {(field) => (
                <Field
                  id="checkout-name"
                  label={t("checkout.name")}
                  error={
                    field.state.meta.errors.length > 0
                      ? t("checkout.errors.name")
                      : null
                  }
                  input={{
                    autoComplete: "name",
                    maxLength: 80,
                    value: field.state.value,
                    onBlur: field.handleBlur,
                    onChange: (e) => field.handleChange(e.target.value),
                  }}
                />
              )}
            </form.Field>
            <form.Field name="phone">
              {(field) => (
                <Field
                  id="checkout-phone"
                  label={t("checkout.phone")}
                  error={
                    field.state.meta.errors.length > 0
                      ? t("checkout.errors.phone")
                      : null
                  }
                  input={{
                    type: "tel",
                    inputMode: "numeric",
                    autoComplete: "tel-national",
                    placeholder: t("checkout.phonePlaceholder"),
                    value: field.state.value,
                    onBlur: field.handleBlur,
                    onChange: (e) =>
                      field.handleChange(maskPhone(e.target.value)),
                  }}
                />
              )}
            </form.Field>
          </div>
        </section>

        <section className="panel" aria-labelledby="checkout-where">
          <h2 id="checkout-where">
            <Stamp tone="violet">
              <span aria-hidden="true">二</span>
            </Stamp>
            {t("checkout.where")}
          </h2>
          <div className="addr">
            <div className="min-w-0">
              <p className="sr-only">{t("checkout.deliverTo")}</p>
              {address ? (
                <>
                  <p>
                    <b>
                      {address.street}, {address.number}
                      {address.complement ? ` - ${address.complement}` : ""}
                    </b>
                  </p>
                  <p className="text-ink-muted">
                    {address.neighborhood} · {address.city}, {address.state} ·{" "}
                    {address.cep}
                  </p>
                </>
              ) : (
                <p>
                  <b>{t("checkout.addAddress")}</b>
                </p>
              )}
            </div>
            <button
              type="button"
              className="ghost"
              onClick={() => setDialogOpen(true)}
            >
              {t("checkout.edit")}
            </button>
          </div>
          <p className="notice">
            <CircleAlert aria-hidden="true" className="size-5" />
            {t("demoNotice.message")}
          </p>
        </section>
      </form>
      <AddressDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      <CheckoutSummary
        formId={FORM_ID}
        closed={closed}
        error={errorKey ? t(`checkout.errors.${errorKey}`) : null}
        pending={order.isPending}
        disabled={order.isPending || !address || closed || items.length === 0}
      />
    </div>
  );
}

type FieldProps = {
  id: string;
  label: string;
  error: string | null;
  input: ComponentProps<"input">;
};

/** Labelled input with its inline error (canvas `.field`). */
function Field({ id, label, error, input }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="err">
          {error}
        </p>
      )}
    </div>
  );
}

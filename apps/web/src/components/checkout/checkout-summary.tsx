import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { restaurantQuery } from "@/api/queries";
import { CartSummary } from "@/components/cart/cart-summary";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { selectTotalCents, useCartStore } from "@/stores/cart";

type Props = {
  formId: string;
  /** The restaurant closed (from its page data or the order response). */
  closed: boolean;
  /** Translated order error to show above the button, if any. */
  error: string | null;
  pending: boolean;
  disabled: boolean;
};

/** Sticky order summary with the place-order button (canvas `.sum`). */
export function CheckoutSummary({
  formId,
  closed,
  error,
  pending,
  disabled,
}: Props) {
  const { t, i18n } = useTranslation();
  const restaurant = useCartStore((s) => s.restaurant);
  const total = useCartStore(selectTotalCents);
  const detail = useQuery({
    ...restaurantQuery(restaurant?.id ?? 0),
    enabled: restaurant !== null,
  });

  return (
    <aside className="sum" aria-labelledby="checkout-summary-title">
      <h2 id="checkout-summary-title">{restaurant?.name}</h2>
      {detail.data && (
        <p className="sum__meta">
          {detail.data.category.title} · {detail.data.neighborhood}
        </p>
      )}
      <CartSummary showFrom={false} />
      {closed && (
        <div className="alert" role="alert">
          <CircleAlert aria-hidden="true" className="size-[22px]" />
          <div>
            {t("checkout.closedTitle", { name: restaurant?.name })}
            <span>{t("checkout.closedBody")}</span>
          </div>
        </div>
      )}
      {error && (
        <p className="alert" role="alert">
          <CircleAlert aria-hidden="true" className="size-[22px]" />
          {error}
        </p>
      )}
      <Button
        type="submit"
        form={formId}
        variant="shu"
        size="lg"
        className="sum__go"
        disabled={disabled}
      >
        {pending ? (
          t("checkout.placing")
        ) : (
          <>
            {t("checkout.placeOrder")}
            {/* The total is read out in the summary above. */}
            <span aria-hidden="true" className="num">
              · {formatBRL(total, i18n.language)}
            </span>
          </>
        )}
      </Button>
    </aside>
  );
}

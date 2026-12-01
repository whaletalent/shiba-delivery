import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { useCartStore } from "@/stores/cart";
import "@/components/checkout/checkout.css";

export const Route = createFileRoute("/checkout")({
  beforeLoad: () => {
    if (useCartStore.getState().items.length === 0) {
      throw redirect({ to: "/restaurants" });
    }
  },
  component: CheckoutPage,
});

function CheckoutPage() {
  const { t } = useTranslation();
  const restaurant = useCartStore((s) => s.restaurant);
  return (
    <div className="co wrap">
      <div className="apptitle">
        {restaurant && (
          <Link
            to="/restaurants/$restaurantId"
            params={{ restaurantId: String(restaurant.id) }}
            className="crumb"
          >
            <span aria-hidden="true">←</span>
            {t("checkout.back", { name: restaurant.name })}
          </Link>
        )}
        <h1 className="d">{t("checkout.title")}</h1>
      </div>
      <CheckoutForm />
    </div>
  );
}
